using Neo4j.Driver;
using Nutri.Api.Dtos;
using Nutri.Api.Models;

namespace Nutri.Api.Repositories;

public class SimilarFoodRepository : ISimilarFoodRepository
{
    private readonly IDriver _driver;
    public SimilarFoodRepository(IDriver driver) => _driver = driver;

    public Task<List<SimilarFoodDto>> GetAsync(string foodId) => Read(
        @"MATCH (:Food {id:$id})-[s:SIMILAR_TO]-(o:Food)
          RETURN o.id AS id, o.name AS name, o.caloriesPer100g AS kcal, s.score AS score
          ORDER BY score DESC, name", foodId);

    public Task<List<SimilarFoodDto>> SuggestAsync(string foodId) => Read(
        @"MATCH (f:Food {id:$id})-[:IN_CATEGORY]->(:Category)<-[:IN_CATEGORY]-(o:Food)
          WHERE o.id <> f.id AND NOT (f)-[:SIMILAR_TO]-(o)
          WITH f, o, CASE WHEN f.caloriesPer100g > o.caloriesPer100g
                          THEN f.caloriesPer100g ELSE o.caloriesPer100g END AS mx
          RETURN DISTINCT o.id AS id, o.name AS name, o.caloriesPer100g AS kcal,
                 1.0 - abs(f.caloriesPer100g - o.caloriesPer100g) / (mx + 1.0) AS score
          ORDER BY score DESC, name LIMIT 10", foodId);

    public async Task<string?> UpsertAsync(string foodId, string otherId, double score)
    {
        if (foodId == otherId) return "Namirnica ne može biti slična samoj sebi";

        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<string?>(async tx =>
        {
            var both = await tx.RunAsync(
                "MATCH (a:Food {id:$a}), (b:Food {id:$b}) RETURN count(*) AS cnt", new { a = foodId, b = otherId });
            if ((await both.SingleAsync())["cnt"].As<long>() == 0) return Err.NotFound;

            var upd = await tx.RunAsync(
                @"MATCH (:Food {id:$a})-[s:SIMILAR_TO]-(:Food {id:$b})
                  SET s.score = $score RETURN count(s) AS cnt",
                new { a = foodId, b = otherId, score });
            if ((await upd.SingleAsync())["cnt"].As<long>() == 0)
                await tx.RunAsync(
                    "MATCH (a:Food {id:$a}), (b:Food {id:$b}) CREATE (a)-[:SIMILAR_TO {score:$score}]->(b)",
                    new { a = foodId, b = otherId, score });
            return null;
        });
    }

    public async Task<bool> DeleteAsync(string foodId, string otherId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<bool>(async tx =>
        {
            var c = await tx.RunAsync(
                "MATCH (:Food {id:$a})-[s:SIMILAR_TO]-(:Food {id:$b}) DELETE s RETURN count(s) AS cnt",
                new { a = foodId, b = otherId });
            return (await c.SingleAsync())["cnt"].As<long>() > 0;
        });
    }

    private async Task<List<SimilarFoodDto>> Read(string cypher, string id)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(cypher, new { id });
            var records = await cursor.ToListAsync();
            return records.Select(r => new SimilarFoodDto(
                r["id"].As<string>(), r["name"].As<string>(),
                Convert.ToDouble(r["kcal"]), Math.Round(Convert.ToDouble(r["score"]), 2))).ToList();
        });
    }
}