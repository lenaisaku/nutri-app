using Neo4j.Driver;
using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public class AdvisoryRepository : IAdvisoryRepository
{
    private readonly IDriver _driver;
    public AdvisoryRepository(IDriver driver) => _driver = driver;

    public async Task<PagedResult<NutritionistCardDto>> ListNutritionistsAsync(string q, int page, int pageSize)
    {
        const string filter = @"WHERE u.role = 'Nutritionist' AND coalesce(u.blocked, false) = false
                                  AND ($q = '' OR toLower(u.name) CONTAINS toLower($q))";
        var p = new { q, skip = (page - 1) * pageSize, limit = pageSize };

        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var total = await Count(tx, $"MATCH (u:User) {filter} RETURN count(u) AS cnt", p);
            var cursor = await tx.RunAsync(
                $@"MATCH (u:User) {filter}
                   RETURN u.id AS id, u.name AS name, u.avatarUrl AS avatar, u.credentials AS cred,
                          COUNT {{ (u)-[:ADVISES {{status:'active'}}]->() }} AS clients
                   ORDER BY toLower(u.name), u.id SKIP $skip LIMIT $limit", p);
            var items = (await cursor.ToListAsync()).Select(r => new NutritionistCardDto(
                r["id"].As<string>(), r["name"].As<string>(), r["avatar"] as string,
                r["cred"] as string, r["clients"].As<long>())).ToList();
            return new PagedResult<NutritionistCardDto>(items, total, page, pageSize);
        });
    }

    public async Task<MyAdvisorDto?> GetAdvisorAsync(string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync<MyAdvisorDto?>(async tx =>
        {
            var c = await tx.RunAsync(
                @"MATCH (n:User)-[r:ADVISES]->(:User {id:$cid})
                  RETURN n.id AS id, n.name AS name, n.avatarUrl AS avatar, r.status AS status", new { cid = clientId });
            var r = (await c.ToListAsync()).FirstOrDefault();
            return r is null ? null
                : new MyAdvisorDto(r["id"].As<string>(), r["name"].As<string>(), r["avatar"] as string, r["status"].As<string>());
        });
    }

    public async Task<string?> RequestAsync(string nutritionistId, string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<string?>(async tx =>
        {
            var ok = await Count(tx,
                @"MATCH (n:User {id:$nid}) WHERE n.role = 'Nutritionist' AND coalesce(n.blocked, false) = false
                  RETURN count(n) AS cnt", new { nid = nutritionistId });
            if (ok == 0) return "Nutricionista nije dostupan";

            var existing = await Count(tx,
                "MATCH (:User)-[r:ADVISES]->(:User {id:$cid}) RETURN count(r) AS cnt", new { cid = clientId });
            if (existing > 0) return "Već imaš nutricionistu ili zahtev na čekanju";

            await tx.RunAsync(
                @"MATCH (n:User {id:$nid}), (c:User {id:$cid})
                  CREATE (n)-[:ADVISES {status:'pending', requestedAt: datetime()}]->(c)",
                new { nid = nutritionistId, cid = clientId });
            return null;
        });
    }

    public async Task<List<ClientDto>> ListClientsAsync(string nutritionistId, string status)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var c = await tx.RunAsync(
                @"MATCH (:User {id:$nid})-[r:ADVISES {status:$status}]->(c:User)
                  RETURN c.id AS id, c.name AS name, c.email AS email, c.avatarUrl AS avatar, r.status AS status
                  ORDER BY toLower(c.name)", new { nid = nutritionistId, status });
            return (await c.ToListAsync()).Select(r => new ClientDto(
                r["id"].As<string>(), r["name"].As<string>(), r["email"].As<string>(),
                r["avatar"] as string, r["status"].As<string>())).ToList();
        });
    }

    public async Task<bool> RespondAsync(string nutritionistId, string clientId, bool accept)
    {
        var cypher = accept
            ? @"MATCH (:User {id:$nid})-[r:ADVISES {status:'pending'}]->(:User {id:$cid})
                SET r.status = 'active', r.since = datetime() RETURN count(r) AS cnt"
            : @"MATCH (:User {id:$nid})-[r:ADVISES {status:'pending'}]->(:User {id:$cid})
                DELETE r RETURN count(r) AS cnt";

        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<bool>(async tx =>
            await Count(tx, cypher, new { nid = nutritionistId, cid = clientId }) > 0);
    }

    public async Task<bool> RemoveAsync(string nutritionistId, string clientId)
    {
        var p = new { nid = nutritionistId, cid = clientId };
        await using var session = _driver.AsyncSession();
        return await session.ExecuteWriteAsync<bool>(async tx =>
        {
            var removed = await Count(tx,
                "MATCH (:User {id:$nid})-[r:ADVISES]->(:User {id:$cid}) DELETE r RETURN count(r) AS cnt", p);
            if (removed == 0) return false;

            await tx.RunAsync(
                "MATCH (:User {id:$nid})-[:CREATED]->(:Plan)-[a:ASSIGNED_TO]->(:User {id:$cid}) DELETE a", p);
            return true;
        });
    }

    public async Task<bool> IsActiveClientAsync(string nutritionistId, string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
            await Count(tx,
                @"MATCH (:User {id:$nid})-[r:ADVISES {status:'active'}]->(:User {id:$cid})
                  RETURN count(r) AS cnt", new { nid = nutritionistId, cid = clientId }) > 0);
    }

    private static async Task<long> Count(IAsyncQueryRunner tx, string cypher, object p)
    {
        var c = await tx.RunAsync(cypher, p);
        return (await c.SingleAsync())["cnt"].As<long>();
    }

    public async Task<string?> GetNoteAsync(string nutritionistId, string clientId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync<string?>(async tx =>
        {
            var c = await tx.RunAsync(
                @"MATCH (:User {id:$nid})-[r:ADVISES {status:'active'}]->(:User {id:$cid})
              RETURN r.note AS note", new { nid = nutritionistId, cid = clientId });
            return (await c.ToListAsync()).FirstOrDefault()?["note"] as string;
        });
    }

    public async Task SetNoteAsync(string nutritionistId, string clientId, string? note)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(async tx =>
        {
            await tx.RunAsync(
                @"MATCH (:User {id:$nid})-[r:ADVISES {status:'active'}]->(:User {id:$cid})
              SET r.note = $note", new { nid = nutritionistId, cid = clientId, note });
        });
    }
}