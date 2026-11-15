using Neo4j.Driver;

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
}