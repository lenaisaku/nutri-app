using Neo4j.Driver;
using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public class FoodRepository : IFoodRepository
{
    private readonly IDriver _driver;
    public FoodRepository(IDriver driver) => _driver = driver;

    public async Task<List<FoodDto>> SearchAsync(string query)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(
                @"MATCH (f:Food) WHERE toLower(f.name) CONTAINS toLower($q)
                  RETURN f.id AS id, f.name AS name, f.caloriesPer100g AS kcal
                  ORDER BY f.name LIMIT 20", new { q = query });
            var records = await cursor.ToListAsync();
            return records.Select(r => new FoodDto(
                r["id"].As<string>(), r["name"].As<string>(), r["kcal"].As<double>())).ToList();
        });
    }

    public Task<List<RecommendationDto>> GetRecommendationsAsync(string userId) =>
        RunRecommendation(
            @"MATCH (u:User {id:$userId})-[:HAS_GOAL]->(:Goal)-[:PRIORITIZES]->(n:Nutrient)<-[c:CONTAINS]-(f:Food)
              WHERE NOT EXISTS { MATCH (u)-[:ALLERGIC_TO]->(:Allergen)<-[:CONTAINS_ALLERGEN]-(f) }
              RETURN f.name AS name, sum(c.amountPer100g) AS score
              ORDER BY score DESC LIMIT 10",
            new { userId });

    public Task<List<RecommendationDto>> GetAlternativesAsync(string userId, string foodId) =>
        RunRecommendation(
            @"MATCH (f:Food {id:$foodId})-[s:SIMILAR_TO]-(alt:Food)
              WHERE NOT EXISTS { MATCH (:User {id:$userId})-[:ALLERGIC_TO]->(:Allergen)<-[:CONTAINS_ALLERGEN]-(alt) }
              RETURN alt.name AS name, s.score AS score ORDER BY score DESC",
            new { userId, foodId });

    private async Task<List<RecommendationDto>> RunRecommendation(string cypher, object p)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(cypher, p);
            var records = await cursor.ToListAsync();
            return records.Select(r => new RecommendationDto(
                r["name"].As<string>(), r["score"].As<double>())).ToList();
        });
    }

    public async Task<FoodDto> CreateAsync(CreateFoodDto dto)
    {
        var id = Guid.NewGuid().ToString();
        var name = dto.Name.Trim();

        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(async tx =>
        {
            await tx.RunAsync(
                "CREATE (f:Food {id:$id, name:$name, caloriesPer100g:$kcal})",
                new { id, name, kcal = dto.CaloriesPer100g });
            await WriteRelations(tx, id, dto);
        });
        return new FoodDto(id, name, dto.CaloriesPer100g);
    }

    public async Task<bool> UpdateAsync(string id, CreateFoodDto dto)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync(async tx =>
        {
            var cursor = await tx.RunAsync(
                "MATCH (f:Food {id:$id}) SET f.name=$name, f.caloriesPer100g=$kcal RETURN count(f) AS n",
                new { id, name = dto.Name.Trim(), kcal = dto.CaloriesPer100g });
            if ((await cursor.SingleAsync())["n"].As<long>() == 0) return false;

            await tx.RunAsync(
                "MATCH (f:Food {id:$id})-[r:IN_CATEGORY|CONTAINS|CONTAINS_ALLERGEN]->() DELETE r", new { id });
            await WriteRelations(tx, id, dto);
            return true;
        });
    }

    public async Task<FoodDetailDto?> GetByIdAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(@"
            MATCH (f:Food {id:$id})
            OPTIONAL MATCH (f)-[:IN_CATEGORY]->(c:Category)
            OPTIONAL MATCH (f)-[:CONTAINS_ALLERGEN]->(a:Allergen)
            WITH f, c, collect(a.name) AS allergens
            RETURN f.id AS id, f.name AS name, f.caloriesPer100g AS kcal, c.name AS category, allergens,
              coalesce([(f)-[r:CONTAINS]->(:Nutrient {name:'Protein'}) | r.amountPer100g][0], 0) AS protein,
              coalesce([(f)-[r:CONTAINS]->(:Nutrient {name:'Ugljeni hidrati'}) | r.amountPer100g][0], 0) AS carbs,
              coalesce([(f)-[r:CONTAINS]->(:Nutrient {name:'Masti'}) | r.amountPer100g][0], 0) AS fat,
              coalesce([(f)-[r:CONTAINS]->(:Nutrient {name:'Vlakna'}) | r.amountPer100g][0], 0) AS fiber, f.imageUrl AS image",
                new { id });
            var r = (await cursor.ToListAsync()).FirstOrDefault();
            if (r is null) return null;
            return new FoodDetailDto(
                r["id"].As<string>(), r["name"].As<string>(), Convert.ToDouble(r["kcal"]),
                r["category"] as string,
                Convert.ToDouble(r["protein"]), Convert.ToDouble(r["carbs"]),
                Convert.ToDouble(r["fat"]), Convert.ToDouble(r["fiber"]),
                r["allergens"].As<List<string>>(), r["image"] as string);
        });
    }

    private static async Task WriteRelations(IAsyncQueryRunner tx, string id, CreateFoodDto dto)
    {
        if (!string.IsNullOrWhiteSpace(dto.Category))
            await tx.RunAsync(
                "MATCH (f:Food {id:$id}), (c:Category {name:$c}) MERGE (f)-[:IN_CATEGORY]->(c)",
                new { id, c = dto.Category });

        await tx.RunAsync(
            @"MATCH (f:Food {id:$id})
          UNWIND [['Protein',$protein],['Ugljeni hidrati',$carbs],['Masti',$fat],['Vlakna',$fiber]] AS p
          MATCH (n:Nutrient {name:p[0]})
          MERGE (f)-[r:CONTAINS]->(n) SET r.amountPer100g = p[1]",
            new { id, protein = dto.Protein, carbs = dto.Carbs, fat = dto.Fat, fiber = dto.Fiber });

        if (dto.Allergens is { Count: > 0 })
            await tx.RunAsync(
                @"MATCH (f:Food {id:$id})
              UNWIND $allergens AS a
              MATCH (al:Allergen {name:a})
              MERGE (f)-[:CONTAINS_ALLERGEN]->(al)",
                new { id, allergens = dto.Allergens });
    }

    public async Task DeleteAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(async tx =>
        {
            await tx.RunAsync("MATCH (f:Food {id:$id}) DETACH DELETE f", new { id });
        });
    }

    public async Task<PagedResult<FoodDto>> SearchPagedAsync(string query, int page, int pageSize)
    {
        const string where = "WHERE toLower(f.name) CONTAINS toLower($q)";

        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var countCursor = await tx.RunAsync($"MATCH (f:Food) {where} RETURN count(f) AS n", new { q = query });
            var total = (await countCursor.SingleAsync())["n"].As<long>();

            var cursor = await tx.RunAsync(
                $@"MATCH (f:Food) {where}
               RETURN f.id AS id, f.name AS name, f.caloriesPer100g AS kcal, f.imageUrl AS image
               ORDER BY f.name, f.id SKIP $skip LIMIT $limit",
                new { q = query, skip = (page - 1) * pageSize, limit = pageSize });
            var records = await cursor.ToListAsync();

            var items = records.Select(r => new FoodDto(
    r["id"].As<string>(), r["name"].As<string>(), Convert.ToDouble(r["kcal"]),
    r["image"] as string)).ToList();
            return new PagedResult<FoodDto>(items, total, page, pageSize);
        });
    }
}