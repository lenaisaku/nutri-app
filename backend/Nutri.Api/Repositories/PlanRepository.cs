using Neo4j.Driver;
using Nutri.Api.Dtos;
using Nutri.Api.Models;

namespace Nutri.Api.Repositories;

public class PlanRepository : IPlanRepository
{
    private readonly IDriver _driver;
    public PlanRepository(IDriver driver) => _driver = driver;

    private const string ListReturn = @"
        RETURN p.id AS id, p.name AS name,
               COUNT { (p)-[:INCLUDES|INCLUDES_RECIPE]->() } AS items,
               COUNT { (p)-[:ASSIGNED_TO]->() } AS clients,
COLLECT { MATCH (p)-[:FOR_GOAL]->(g:Goal) RETURN g.name AS n ORDER BY n } AS goals,
COLLECT { MATCH (p)-[:SUITABLE_FOR]->(a:Allergen) RETURN a.name AS n ORDER BY n } AS safeFor
        ORDER BY toLower(p.name)";

    public Task<List<PlanListItemDto>> ListAsync(string authorId) =>
        ReadList($"MATCH (:User {{id:$a}})-[:CREATED]->(p:Plan) {ListReturn}", new { a = authorId });

    public Task<List<PlanListItemDto>> ListAssignedToAsync(string authorId, string clientId) =>
        ReadList($"MATCH (:User {{id:$a}})-[:CREATED]->(p:Plan)-[:ASSIGNED_TO]->(:User {{id:$c}}) {ListReturn}",
            new { a = authorId, c = clientId });

    private async Task<List<PlanListItemDto>> ReadList(string cypher, object p)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var c = await tx.RunAsync(cypher, p);
            return (await c.ToListAsync()).Select(r => new PlanListItemDto(
                r["id"].As<string>(), r["name"].As<string>(), r["items"].As<long>(), r["clients"].As<long>(), r["goals"].As<List<string>>(), r["safeFor"].As<List<string>>())).ToList();
        });
    }

    public async Task<PlanDetailDto?> GetAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync<PlanDetailDto?>(async tx =>
        {
           var h = await tx.RunAsync(
    @"MATCH (p:Plan {id:$id}) OPTIONAL MATCH (au:User)-[:CREATED]->(p)
      RETURN p.id AS id, p.name AS name, p.notes AS notes, au.name AS author,
             COLLECT { MATCH (p)-[:FOR_GOAL]->(g:Goal) RETURN g.name AS n ORDER BY n } AS goals,
             COLLECT { MATCH (p)-[:SUITABLE_FOR]->(a:Allergen) RETURN a.name AS n ORDER BY n } AS safeFor",
    new { id });
            var head = (await h.ToListAsync()).FirstOrDefault();
            if (head is null) return null;

            var items = new List<PlanItemDto>();

            var foods = await tx.RunAsync(
                @"MATCH (:Plan {id:$id})-[x:INCLUDES]->(f:Food)
                  RETURN x.day AS day, x.mealType AS mealType, f.id AS refId, f.name AS name,
                         x.amount AS amount, x.amount / 100.0 * f.caloriesPer100g AS kcal,
                         x.amount / 100.0 * coalesce([(f)-[rp:CONTAINS]->(:Nutrient {name:'Protein'}) | rp.amountPer100g][0], 0) AS protein,
                         x.amount / 100.0 * coalesce([(f)-[rc:CONTAINS]->(:Nutrient {name:'Ugljeni hidrati'}) | rc.amountPer100g][0], 0) AS carbs,
                         x.amount / 100.0 * coalesce([(f)-[rf:CONTAINS]->(:Nutrient {name:'Masti'}) | rf.amountPer100g][0], 0) AS fat", new { id });
            foreach (var r in await foods.ToListAsync())
                items.Add(new PlanItemDto(Convert.ToInt32(r["day"]), r["mealType"].As<string>(),
                    r["refId"].As<string>(), null, r["name"].As<string>(),
                    Convert.ToDouble(r["amount"]), "g", Math.Round(Convert.ToDouble(r["kcal"]), 0),
                    Math.Round(Convert.ToDouble(r["protein"]), 1), Math.Round(Convert.ToDouble(r["carbs"]), 1), Math.Round(Convert.ToDouble(r["fat"]), 1)));

            var recipes = await tx.RunAsync(
                @"MATCH (:Plan {id:$id})-[x:INCLUDES_RECIPE]->(r:Recipe)
                  CALL { WITH r OPTIONAL MATCH (r)-[i:HAS_INGREDIENT]->(f:Food)
                         RETURN sum(i.grams / 100.0 * coalesce(f.caloriesPer100g, 0)) AS total }
                  CALL { WITH r OPTIONAL MATCH (r)-[i:HAS_INGREDIENT]->(f:Food)
                         OPTIONAL MATCH (f)-[n:CONTAINS]->(:Nutrient {name:'Protein'})
                         RETURN sum(i.grams / 100.0 * coalesce(n.amountPer100g, 0)) AS protein }
                  CALL { WITH r OPTIONAL MATCH (r)-[i:HAS_INGREDIENT]->(f:Food)
                         OPTIONAL MATCH (f)-[n:CONTAINS]->(:Nutrient {name:'Ugljeni hidrati'})
                         RETURN sum(i.grams / 100.0 * coalesce(n.amountPer100g, 0)) AS carbs }
                  CALL { WITH r OPTIONAL MATCH (r)-[i:HAS_INGREDIENT]->(f:Food)
                         OPTIONAL MATCH (f)-[n:CONTAINS]->(:Nutrient {name:'Masti'})
                         RETURN sum(i.grams / 100.0 * coalesce(n.amountPer100g, 0)) AS fat }
                  RETURN x.day AS day, x.mealType AS mealType, r.id AS refId, r.name AS name,
                         x.amount AS amount, x.amount * total / r.servings AS kcal,
                         x.amount * protein / r.servings AS protein, x.amount * carbs / r.servings AS carbs,
                         x.amount * fat / r.servings AS fat", new { id });
            foreach (var r in await recipes.ToListAsync())
                items.Add(new PlanItemDto(Convert.ToInt32(r["day"]), r["mealType"].As<string>(),
                    null, r["refId"].As<string>(), r["name"].As<string>(),
                    Convert.ToDouble(r["amount"]), "porcija", Math.Round(Convert.ToDouble(r["kcal"]), 0),
                    Math.Round(Convert.ToDouble(r["protein"]), 1), Math.Round(Convert.ToDouble(r["carbs"]), 1), Math.Round(Convert.ToDouble(r["fat"]), 1)));

            items = items.OrderBy(i => i.Day)
                         .ThenBy(i => Array.IndexOf(PlanMealTypes.All, i.MealType))
                         .ThenBy(i => i.Name).ToList();

            return new PlanDetailDto(head["id"].As<string>(), head["name"].As<string>(),
                head["notes"] as string, head["author"] as string ?? "Obrisan nalog", items,head["goals"].As<List<string>>(), head["safeFor"].As<List<string>>());
        });
    }

    public async Task<string?> GetAuthorIdAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var c = await tx.RunAsync(
                "MATCH (u:User)-[:CREATED]->(:Plan {id:$id}) RETURN u.id AS id", new { id });
            return (await c.ToListAsync()).FirstOrDefault()?["id"].As<string>();
        });
    }

    public async Task<(string? Id, string? Error)> CreateAsync(string authorId, SavePlanDto dto)
    {
        var id = Guid.NewGuid().ToString();
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<(string? Id, string? Error)>(async tx =>
        {
            var error = await Check(tx, dto);
            if (error is not null) return (null, error);

            await tx.RunAsync(
                @"MATCH (u:User {id:$authorId})
                  CREATE (p:Plan {id:$id, name:$name, notes:$notes, createdAt:datetime()})
                  CREATE (u)-[:CREATED]->(p)",
                new { authorId, id, name = dto.Name.Trim(), notes = dto.Notes });
            await Write(tx, id, dto.Items);
            await TagWriter.WriteAsync(tx, "Plan", id, dto.Goals, dto.SafeFor);
            return (id, null);
        });
    }

    public async Task<string?> UpdateAsync(string id, SavePlanDto dto)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<string?>(async tx =>
        {
            var error = await Check(tx, dto);
            if (error is not null) return error;

            await tx.RunAsync(
                @"MATCH (p:Plan {id:$id}) SET p.name = $name, p.notes = $notes
                  WITH p OPTIONAL MATCH (p)-[x:INCLUDES|INCLUDES_RECIPE]->() DELETE x",
                new { id, name = dto.Name.Trim(), notes = dto.Notes });
            await Write(tx, id, dto.Items);
            await TagWriter.WriteAsync(tx, "Plan", id, dto.Goals, dto.SafeFor);
            return null;
        });
    }

    public async Task DeleteAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(async tx =>
        {
            await tx.RunAsync("MATCH (p:Plan {id:$id}) DETACH DELETE p", new { id });
        });
    }

    public async Task<bool> AssignAsync(string planId, string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<bool>(async tx =>
        {
            var c = await tx.RunAsync(
                @"MATCH (p:Plan {id:$p}), (c:User {id:$c})
                  MERGE (p)-[a:ASSIGNED_TO]->(c) ON CREATE SET a.since = datetime()
                  RETURN count(a) AS cnt", new { p = planId, c = clientId });
            return (await c.SingleAsync())["cnt"].As<long>() > 0;
        });
    }

    public async Task<bool> UnassignAsync(string planId, string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<bool>(async tx =>
        {
            var c = await tx.RunAsync(
                "MATCH (:Plan {id:$p})-[a:ASSIGNED_TO]->(:User {id:$c}) DELETE a RETURN count(a) AS cnt",
                new { p = planId, c = clientId });
            return (await c.SingleAsync())["cnt"].As<long>() > 0;
        });
    }

    public async Task<bool> IsAssignedAsync(string planId, string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var c = await tx.RunAsync(
                "MATCH (:Plan {id:$p})-[a:ASSIGNED_TO]->(:User {id:$c}) RETURN count(a) AS cnt",
                new { p = planId, c = clientId });
            return (await c.SingleAsync())["cnt"].As<long>() > 0;
        });
    }

    public async Task<List<string>> AssignedIdsAsync(string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var c = await tx.RunAsync(
                "MATCH (p:Plan)-[:ASSIGNED_TO]->(:User {id:$c}) RETURN p.id AS id", new { c = clientId });
            return (await c.ToListAsync()).Select(r => r["id"].As<string>()).ToList();
        });
    }

    private static List<Dictionary<string, object>> Refs(List<PlanItemInput> items, Func<PlanItemInput, string?> pick) =>
        items.Where(i => !string.IsNullOrWhiteSpace(pick(i)))
             .Select(i => new Dictionary<string, object>
             {
                 ["refId"] = pick(i)!, ["day"] = i.Day, ["mealType"] = i.MealType, ["amount"] = i.Amount
             }).ToList();

    private static async Task<string?> Check(IAsyncQueryRunner tx, SavePlanDto dto)
{
    var foods = Refs(dto.Items, i => i.FoodId);
    var recipes = Refs(dto.Items, i => i.RecipeId);

    if (foods.Count > 0 && await CountMatches(tx, "Food", foods) != foods.Count)
        return "Neka namirnica iz plana ne postoji";
    if (recipes.Count > 0 && await CountMatches(tx, "Recipe", recipes) != recipes.Count)
        return "Neki recept iz plana ne postoji";

    if (dto.SafeFor is { Count: > 0 })
    {
        var c = await tx.RunAsync(
            @"CALL {
                UNWIND $foods AS it MATCH (:Food {id:it.refId})-[:CONTAINS_ALLERGEN]->(a:Allergen) RETURN a.name AS n
                UNION
                UNWIND $recipes AS it MATCH (:Recipe {id:it.refId})-[:HAS_INGREDIENT]->(:Food)-[:CONTAINS_ALLERGEN]->(a:Allergen) RETURN a.name AS n
              }
              WITH n WHERE n IN $safeFor
              RETURN collect(DISTINCT n) AS bad", new { foods, recipes, safeFor = dto.SafeFor });
        var bad = (await c.SingleAsync())["bad"].As<List<string>>();
        if (bad.Count > 0)
            return $"Plan sadrži alergen koji je označen kao izbegnut: {string.Join(", ", bad)}";
    }
    return null;
}
    private static async Task<long> CountMatches(IAsyncQueryRunner tx, string label, List<Dictionary<string, object>> items)
    {
        var c = await tx.RunAsync($"UNWIND $items AS it MATCH (x:{label} {{id:it.refId}}) RETURN count(*) AS cnt", new { items });
        return (await c.SingleAsync())["cnt"].As<long>();
    }

    private static async Task Write(IAsyncQueryRunner tx, string planId, List<PlanItemInput> items)
    {
        var foods = Refs(items, i => i.FoodId);
        var recipes = Refs(items, i => i.RecipeId);

        if (foods.Count > 0)
            await tx.RunAsync(
                @"MATCH (p:Plan {id:$planId}) UNWIND $items AS it MATCH (f:Food {id:it.refId})
                  CREATE (p)-[:INCLUDES {day:it.day, mealType:it.mealType, amount:it.amount}]->(f)",
                new { planId, items = foods });
        if (recipes.Count > 0)
            await tx.RunAsync(
                @"MATCH (p:Plan {id:$planId}) UNWIND $items AS it MATCH (r:Recipe {id:it.refId})
                  CREATE (p)-[:INCLUDES_RECIPE {day:it.day, mealType:it.mealType, amount:it.amount}]->(r)",
                new { planId, items = recipes });
    }
}