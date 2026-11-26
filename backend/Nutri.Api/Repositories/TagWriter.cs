using Neo4j.Driver;

namespace Nutri.Api.Repositories;

public static class TagWriter
{
    public static async Task WriteAsync(IAsyncQueryRunner tx, string label, string id,
        List<string>? goals, List<string>? safeFor)
    {
        await tx.RunAsync($"MATCH (x:{label} {{id:$id}})-[r:FOR_GOAL|SUITABLE_FOR]->() DELETE r", new { id });

        if (goals is { Count: > 0 })
            await tx.RunAsync(
                $@"MATCH (x:{label} {{id:$id}})
                   UNWIND $goals AS g MATCH (n:Goal {{name:g}}) MERGE (x)-[:FOR_GOAL]->(n)",
                new { id, goals });

        if (safeFor is { Count: > 0 })
            await tx.RunAsync(
                $@"MATCH (x:{label} {{id:$id}})
                   UNWIND $safeFor AS a MATCH (n:Allergen {{name:a}}) MERGE (x)-[:SUITABLE_FOR]->(n)",
                new { id, safeFor });
    }
}