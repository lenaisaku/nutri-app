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
        });

        return new FoodDto(id, name, dto.CaloriesPer100g);
    }

    public async Task DeleteAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
            "MATCH (f:Food {id:$id}) DETACH DELETE f", new { id }));
    }
}