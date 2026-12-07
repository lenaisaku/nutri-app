using Neo4j.Driver;

namespace Nutri.Api.Repositories;

public class ImageRepository : IImageRepository
{
    private static readonly Dictionary<string, string> Labels = new()
    {
        ["foods"] = "Food",
        ["recipes"] = "Recipe",
    };

    private readonly IDriver _driver;
    public ImageRepository(IDriver driver) => _driver = driver;

    public async Task<(bool Exists, string? Url)> GetAsync(string kind, string id)
    {
        var label = Labels[kind];
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync<(bool Exists, string? Url)>(async tx =>
        {
            var c = await tx.RunAsync($"MATCH (n:{label} {{id:$id}}) RETURN n.imageUrl AS url", new { id });
            var r = (await c.ToListAsync()).FirstOrDefault();
            return r is null ? (false, null) : (true, r["url"] as string);
        });
    }

    public async Task SetAsync(string kind, string id, string url)
    {
        var label = Labels[kind];
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(async tx =>
        {
            await tx.RunAsync($"MATCH (n:{label} {{id:$id}}) SET n.imageUrl = $url", new { id, url });
        });
    }
}