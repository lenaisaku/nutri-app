using Neo4j.Driver;
using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public class LookupRepository : ILookupRepository
{
    private static readonly Dictionary<string, string> Labels = new()
    {
        ["allergens"] = "Allergen",
        ["goals"] = "Goal",
        ["categories"] = "Category",
    };

    private readonly IDriver _driver;
    public LookupRepository(IDriver driver) => _driver = driver;

    public async Task<LookupsDto> GetAllAsync()
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var goals = await Names(tx, "Goal");
            var allergens = await Names(tx, "Allergen");
            var categories = await Names(tx, "Category");

            var cursor = await tx.RunAsync(
                "MATCH (g:Goal) RETURN g.name AS name, coalesce(g.calorieAdjust, 0) AS adj");
            var records = await cursor.ToListAsync();
            var adjust = records.ToDictionary(r => r["name"].As<string>(), r => (int)r["adj"].As<long>());

            return new LookupsDto(goals, allergens, categories, adjust);
        });
    }

    public async Task<List<LookupItemDto>?> ListAsync(string kind)
    {
        if (!Labels.TryGetValue(kind, out var label)) return null;
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(
     $"MATCH (n:{label}) OPTIONAL MATCH (n)-[:PRIORITIZES]->(x:Nutrient) RETURN n.name AS name, COUNT {{ (n)<--() }} AS used, collect(x.name) AS nutrients, n.calorieAdjust AS adjust ORDER BY name");
            var records = await cursor.ToListAsync();
            return records.Select(r => new LookupItemDto(
                r["name"].As<string>(),
                r["used"].As<long>(),
                r["nutrients"].As<List<string>>(),
                r["adjust"].As<long?>() is long a ? (int)a : (int?)null)).ToList();
        });
    }

    public async Task<string?> AddAsync(string kind, string name, List<string>? nutrients, int? calorieAdjust)
    {
        if (!Labels.TryGetValue(kind, out var label)) return "Nepoznata vrsta šifarnika";
        name = name.Trim();

        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync(async tx =>
        {
            if (await Count(tx, $"MATCH (n:{label} {{name:$name}}) RETURN count(n) AS n", new { name }) > 0)
                return "Već postoji";

            await tx.RunAsync($"CREATE (n:{label} {{name:$name}})", new { name });

            if (label == "Goal" && nutrients is { Count: > 0 })
                await tx.RunAsync(
                    @"MATCH (g:Goal {name:$name})
                      UNWIND $nutrients AS x
                      MATCH (n:Nutrient {name:x})
                      MERGE (g)-[:PRIORITIZES]->(n)",
                    new { name, nutrients });
            if (label == "Goal" && calorieAdjust is not null)
                await tx.RunAsync("MATCH (g:Goal {name:$name}) SET g.calorieAdjust = $adj",
                    new { name, adj = calorieAdjust.Value });

            return null;
        });
    }

    public async Task<string?> RenameAsync(string kind, string oldName, string newName)
    {
        if (!Labels.TryGetValue(kind, out var label)) return "Nepoznata vrsta šifarnika";
        newName = newName.Trim();

        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync(async tx =>
        {
            if (await Count(tx, $"MATCH (n:{label} {{name:$oldName}}) RETURN count(n) AS n", new { oldName }) == 0)
                return "Stavka ne postoji";
            if (newName != oldName &&
                await Count(tx, $"MATCH (n:{label} {{name:$newName}}) RETURN count(n) AS n", new { newName }) > 0)
                return "Stavka sa tim nazivom već postoji";

            await tx.RunAsync($"MATCH (n:{label} {{name:$oldName}}) SET n.name = $newName", new { oldName, newName });
            return null;
        });
    }


    public async Task<string?> UpdateNutrientsAsync(string kind, string name, List<string>? nutrients)
    {
        if (kind != "goals") return "Nutrijenti se mogu podešavati samo za ciljeve";
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync(async tx =>
        {
            var exists = await Count(tx, "MATCH (g:Goal {name:$name}) RETURN count(g) AS n", new { name });
            if (exists == 0) return "Cilj ne postoji";
            await tx.RunAsync("MATCH (g:Goal {name:$name})-[r:PRIORITIZES]->() DELETE r", new { name });
            if (nutrients is { Count: > 0 })
                await tx.RunAsync(@"MATCH (g:Goal {name:$name}) UNWIND $nutrients AS x
                                   MATCH (n:Nutrient {name:x}) MERGE (g)-[:PRIORITIZES]->(n)", new { name, nutrients });
            return null;
        });
    }

    public async Task<string?> DeleteAsync(string kind, string name)
    {
        if (!Labels.TryGetValue(kind, out var label)) return "Nepoznata vrsta šifarnika";

        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync(async tx =>
        {
            var used = await Count(tx,
                $"MATCH (n:{label} {{name:$name}}) RETURN COUNT {{ (n)<--() }} AS n", new { name });
            if (used > 0) return $"Stavka se koristi ({used}) i ne može da se obriše";

            await tx.RunAsync($"MATCH (n:{label} {{name:$name}}) DETACH DELETE n", new { name });
            return null;
        });
    }

    public async Task<string?> UpdateCalorieAdjustAsync(string kind, string name, int percent)
    {
        if (kind != "goals") return "Kalorijsko prilagođavanje postoji samo za ciljeve";
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync(async tx =>
        {
            if (await Count(tx, "MATCH (g:Goal {name:$name}) RETURN count(g) AS n", new { name }) == 0)
                return "Cilj ne postoji";
            await tx.RunAsync("MATCH (g:Goal {name:$name}) SET g.calorieAdjust = $percent", new { name, percent });
            return null;
        });
    }

    private static async Task<long> Count(IAsyncQueryRunner tx, string cypher, object p)
    {
        var cursor = await tx.RunAsync(cypher, p);
        return (await cursor.SingleAsync())["n"].As<long>();
    }

    private static async Task<List<string>> Names(IAsyncQueryRunner tx, string label)
    {
        var cursor = await tx.RunAsync($"MATCH (n:{label}) RETURN n.name AS name ORDER BY name");
        var records = await cursor.ToListAsync();
        return records.Select(r => r["name"].As<string>()).ToList();
    }
}