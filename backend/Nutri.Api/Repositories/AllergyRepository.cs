using Neo4j.Driver;
using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public class AllergyRepository : IAllergyRepository
{
    private readonly IDriver _driver;
    public AllergyRepository(IDriver driver) => _driver = driver;

    public async Task<List<string>> GetConflictsAsync(string userId, string foodId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(
                @"MATCH (:User {id:$userId})-[:ALLERGIC_TO]->(a:Allergen)<-[:CONTAINS_ALLERGEN]-(:Food {id:$foodId})
                  RETURN a.name AS name ORDER BY name",
                new { userId, foodId });
            var records = await cursor.ToListAsync();
            return records.Select(r => r["name"].As<string>()).ToList();
        });
    }

    public async Task<List<AlternativeDto>> GetSafeAlternativesAsync(string userId, string foodId, int limit)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            // 1) eksplicitno slicne namirnice (SIMILAR_TO), bez korisnikovih alergena
            var similar = await tx.RunAsync(
                @"MATCH (f:Food {id:$foodId})-[s:SIMILAR_TO]-(alt:Food)
                  WHERE alt <> f
                    AND NOT EXISTS { MATCH (:User {id:$userId})-[:ALLERGIC_TO]->(:Allergen)<-[:CONTAINS_ALLERGEN]-(alt) }
                  RETURN alt.id AS id, alt.name AS name, alt.caloriesPer100g AS kcal, coalesce(s.score, 0.5) AS score
                  ORDER BY score DESC LIMIT $limit",
                new { userId, foodId, limit });

            // 2) ista kategorija, najblize po kalorijama (dopuna ako nema dovoljno slicnih)
            var sameCategory = await tx.RunAsync(
                @"MATCH (f:Food {id:$foodId})-[:IN_CATEGORY]->(:Category)<-[:IN_CATEGORY]-(alt:Food)
                  WHERE alt <> f
                    AND NOT EXISTS { MATCH (:User {id:$userId})-[:ALLERGIC_TO]->(:Allergen)<-[:CONTAINS_ALLERGEN]-(alt) }
                  RETURN alt.id AS id, alt.name AS name, alt.caloriesPer100g AS kcal, 0.0 AS score
                  ORDER BY abs(alt.caloriesPer100g - f.caloriesPer100g) LIMIT $limit",
                new { userId, foodId, limit });

            var result = new List<AlternativeDto>();
            foreach (var r in (await similar.ToListAsync()).Concat(await sameCategory.ToListAsync()))
            {
                var id = r["id"].As<string>();
                if (result.Any(a => a.Id == id)) continue;
                result.Add(new AlternativeDto(id, r["name"].As<string>(),
                    Convert.ToDouble(r["kcal"]), Convert.ToDouble(r["score"])));
            }
            return result.Take(limit).ToList();
        });
    }
}
