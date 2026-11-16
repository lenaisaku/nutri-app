using Neo4j.Driver;
using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public class LookupRepository : ILookupRepository
{
    private readonly IDriver _driver;
    public LookupRepository(IDriver driver) => _driver = driver;

    public async Task<LookupsDto> GetAllAsync()
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
            new LookupsDto(
                await Names(tx, "Goal"),
                await Names(tx, "Allergen"),
                await Names(tx, "Category")));
    }

    private static async Task<List<string>> Names(IAsyncQueryRunner tx, string label)
    {
        var cursor = await tx.RunAsync($"MATCH (n:{label}) RETURN n.name AS name ORDER BY name");
        var records = await cursor.ToListAsync();
        return records.Select(r => r["name"].As<string>()).ToList();
    }
}