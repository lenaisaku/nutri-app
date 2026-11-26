using Neo4j.Driver;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Org.BouncyCastle.Asn1;

namespace Nutri.Api.Repositories;

public class RecipeRepository : IRecipeRepository
{
    private readonly IDriver _driver;
    public RecipeRepository(IDriver driver) => _driver = driver;

    private record Row(string Id, string Name, string? Description, string? Instructions, int Servings,
    string AuthorId, string Author, NutrientTotals Total, List<string> Allergens, bool Mine,
    string? Image, List<string> Goals, List<string> SafeFor);

    private static string Nut(string nutrient, string alias) =>
        $"sum(i.grams / 100.0 * coalesce([(f)-[c:CONTAINS]->(:Nutrient {{name:'{nutrient}'}}) | c.amountPer100g][0], 0)) AS {alias}";

    private static readonly string Select = $@"
        OPTIONAL MATCH (r)-[i:HAS_INGREDIENT]->(f:Food)
        WITH r, sum(i.grams / 100.0 * coalesce(f.caloriesPer100g, 0)) AS kcal,
             {Nut("Protein", "protein")}, {Nut("Ugljeni hidrati", "carbs")}, {Nut("Masti", "fat")}
        OPTIONAL MATCH (au:User)-[:AUTHORED]->(r)
        RETURN r.id AS id, r.name AS name, r.description AS description, r.instructions AS instructions,
               r.servings AS servings, r.imageUrl AS image, au.id AS authorId, au.name AS author, kcal, protein, carbs, fat,
               COLLECT {{ MATCH (r)-[:HAS_INGREDIENT]->(:Food)-[:CONTAINS_ALLERGEN]->(a:Allergen)
                          RETURN DISTINCT a.name AS n ORDER BY n }} AS allergens,
               EXISTS {{ MATCH (r)-[:HAS_INGREDIENT]->(:Food)-[:CONTAINS_ALLERGEN]->(:Allergen)<-[:ALLERGIC_TO]-(:User {{id:$userId}}) }} AS mine,
COLLECT {{ MATCH (r)-[:FOR_GOAL]->(g:Goal) RETURN g.name AS n ORDER BY n }} AS goals,
COLLECT {{ MATCH (r)-[:SUITABLE_FOR]->(a2:Allergen) RETURN a2.name AS n ORDER BY n }} AS safeFor
        ORDER BY toLower(r.name), r.id";

    public async Task<PagedResult<RecipeListItemDto>> SearchAsync(
    string userId, string q, string authorId, bool safeOnly, string goal, int page, int pageSize)
    {
        const string filter = @"WHERE ($q = '' OR toLower(r.name) CONTAINS toLower($q))
            AND ($authorId = '' OR EXISTS { MATCH (:User {id:$authorId})-[:AUTHORED]->(r) })
            AND (NOT $safeOnly OR NOT EXISTS {
                  MATCH (r)-[:HAS_INGREDIENT]->(:Food)-[:CONTAINS_ALLERGEN]->(:Allergen)<-[:ALLERGIC_TO]-(:User {id:$userId}) }) AND ($goal = '' OR EXISTS { MATCH (r)-[:FOR_GOAL]->(:Goal {name:$goal}) })";
        var p = new { userId, q, authorId, safeOnly, skip = (page - 1) * pageSize, limit = pageSize, goal };

        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cnt = await tx.RunAsync($"MATCH (r:Recipe) {filter} RETURN count(r) AS cnt", p);
            var total = (await cnt.SingleAsync())["cnt"].As<long>();

            var cursor = await tx.RunAsync(
                $"MATCH (r:Recipe) {filter} WITH r ORDER BY toLower(r.name), r.id SKIP $skip LIMIT $limit {Select}", p);
            var items = (await cursor.ToListAsync()).Select(Map).Select(row => new RecipeListItemDto(
                row.Id, row.Name, row.Description, row.Servings, row.Author,
                Per(row.Total, row.Servings), row.Allergens, row.Mine, row.Image, row.Goals, row.SafeFor)).ToList();

            return new PagedResult<RecipeListItemDto>(items, total, page, pageSize);
        });
    }

    public async Task<RecipeDetailDto?> GetAsync(string userId, string id)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync<RecipeDetailDto?>(async tx =>
        {
            var cursor = await tx.RunAsync($"MATCH (r:Recipe {{id:$id}}) {Select}", new { id, userId });
            var rows = await cursor.ToListAsync();
            if (rows.Count == 0) return null;
            var row = Map(rows[0]);

            var ic = await tx.RunAsync(
                @"MATCH (:Recipe {id:$id})-[i:HAS_INGREDIENT]->(f:Food)
                  RETURN f.id AS foodId, f.name AS name, i.grams AS grams,
                         i.grams / 100.0 * f.caloriesPer100g AS kcal
                  ORDER BY name", new { id });
            var ingredients = (await ic.ToListAsync()).Select(x => new RecipeIngredientDto(
                x["foodId"].As<string>(), x["name"].As<string>(),
                Convert.ToDouble(x["grams"]), Math.Round(Convert.ToDouble(x["kcal"]), 0))).ToList();

            return new RecipeDetailDto(row.Id, row.Name, row.Description, row.Instructions, row.Servings,
                row.AuthorId, row.Author, row.Total, Per(row.Total, row.Servings),
                row.Allergens, row.Mine, ingredients, row.Image, row.Goals, row.SafeFor);
        });
    }

    public async Task<long> FoodUsageAsync(string foodId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var c = await tx.RunAsync(
                "MATCH (f:Food {id:$id}) RETURN COUNT { (f)<-[:HAS_INGREDIENT|INCLUDES]-() } AS cnt", new { id = foodId });
            var rows = await c.ToListAsync();
            return rows.Count == 0 ? 0L : rows[0]["cnt"].As<long>();
        });
    }

    public async Task<(string? Id, string? Error)> CreateAsync(string authorId, SaveRecipeDto dto)
    {
        var id = Guid.NewGuid().ToString();
        var items = Merge(dto.Ingredients);

        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<(string? Id, string? Error)>(async tx =>
        {
            var error = await CheckFoods(tx, items);
            if (error is not null) return (null, error);
            error = await CheckSafe(tx, items, dto.SafeFor);
            if (error is not null) return (null, error);
            await tx.RunAsync(
                @"MATCH (u:User {id:$authorId})
                  CREATE (r:Recipe {id:$id, name:$name, description:$description,
                                    instructions:$instructions, servings:$servings, createdAt:datetime()})
                  CREATE (u)-[:AUTHORED]->(r)",
                new
                {
                    authorId,
                    id,
                    name = dto.Name.Trim(),
                    description = dto.Description,
                    instructions = dto.Instructions,
                    servings = dto.Servings
                });
            await WriteIngredients(tx, id, items);
            await TagWriter.WriteAsync(tx, "Recipe", id, dto.Goals, dto.SafeFor);
            return (id, null);
        });
    }

    public async Task<string?> UpdateAsync(string id, SaveRecipeDto dto)
    {
        var items = Merge(dto.Ingredients);

        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<string?>(async tx =>
        {
            var error = await CheckFoods(tx, items);
            if (error is not null) return error;
            error = await CheckSafe(tx, items, dto.SafeFor);
            if (error is not null) return error;
            var c = await tx.RunAsync(
                @"MATCH (r:Recipe {id:$id})
                  SET r.name = $name, r.description = $description,
                      r.instructions = $instructions, r.servings = $servings
                  WITH r OPTIONAL MATCH (r)-[x:HAS_INGREDIENT]->() DELETE x
                  RETURN count(r) AS cnt",
                new
                {
                    id,
                    name = dto.Name.Trim(),
                    description = dto.Description,
                    instructions = dto.Instructions,
                    servings = dto.Servings
                });
            if ((await c.SingleAsync())["cnt"].As<long>() == 0) return Err.NotFound;

            await WriteIngredients(tx, id, items);
            await TagWriter.WriteAsync(tx, "Recipe", id, dto.Goals, dto.SafeFor);

            return null;
        });
    }

    public async Task<string?> DeleteAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<string?>(async tx =>
        {
            var c = await tx.RunAsync(
                "MATCH (r:Recipe {id:$id}) RETURN COUNT { (r)<-[:INCLUDES_RECIPE]-() } AS used", new { id });
            var rows = await c.ToListAsync();
            if (rows.Count == 0) return Err.NotFound;

            var used = rows[0]["used"].As<long>();
            if (used > 0) return $"Recept se koristi u planovima ishrane ({used}) i ne može da se obriše";

            await tx.RunAsync("MATCH (r:Recipe {id:$id}) DETACH DELETE r", new { id });
            return null;
        });
    }

    private static List<Dictionary<string, object>> Merge(List<RecipeIngredientInput> list) =>
        list.GroupBy(i => i.FoodId)
            .Select(g => new Dictionary<string, object> { ["foodId"] = g.Key, ["grams"] = g.Sum(x => x.Grams) })
            .ToList();

    private static async Task<string?> CheckFoods(IAsyncQueryRunner tx, List<Dictionary<string, object>> items)
    {
        var c = await tx.RunAsync(
            "UNWIND $items AS it MATCH (f:Food {id:it.foodId}) RETURN count(*) AS cnt", new { items });
        return (await c.SingleAsync())["cnt"].As<long>() == items.Count ? null : "Neka namirnica ne postoji";
    }

    private static async Task WriteIngredients(IAsyncQueryRunner tx, string id, List<Dictionary<string, object>> items)
    {
        await tx.RunAsync(
            @"MATCH (r:Recipe {id:$id})
              UNWIND $items AS it
              MATCH (f:Food {id:it.foodId})
              CREATE (r)-[:HAS_INGREDIENT {grams: it.grams}]->(f)", new { id, items });
    }

    private static Row Map(IRecord r)
    {
        double D(string k) => Math.Round(Convert.ToDouble(r[k]), 1);
        return new Row(
            r["id"].As<string>(), r["name"].As<string>(),
            r["description"] as string, r["instructions"] as string,
            Convert.ToInt32(r["servings"]),
            r["authorId"] as string ?? "", r["author"] as string ?? "Obrisan nalog",
            new NutrientTotals(D("kcal"), D("protein"), D("carbs"), D("fat")),
            r["allergens"].As<List<string>>(), r["mine"].As<bool>(), r["image"] as string,
r["goals"].As<List<string>>(), r["safeFor"].As<List<string>>());
    }

    private static NutrientTotals Per(NutrientTotals t, int s) => new(
        Math.Round(t.Calories / s, 1), Math.Round(t.Protein / s, 1),
        Math.Round(t.Carbs / s, 1), Math.Round(t.Fat / s, 1));

    private static async Task<string?> CheckSafe(IAsyncQueryRunner tx,
    List<Dictionary<string, object>> items, List<string>? safeFor)
    {
        if (safeFor is not { Count: > 0 }) return null;
        var c = await tx.RunAsync(
            @"UNWIND $items AS it
          MATCH (f:Food {id:it.foodId})-[:CONTAINS_ALLERGEN]->(a:Allergen)
          WHERE a.name IN $safeFor
          RETURN collect(DISTINCT a.name) AS bad", new { items, safeFor });
        var bad = (await c.SingleAsync())["bad"].As<List<string>>();
        return bad.Count == 0 ? null
            : $"Recept sadrži alergen koji je označen kao izbegnut: {string.Join(", ", bad)}";
    }
}