using Neo4j.Driver;
using Nutri.Api.Dtos;
using Nutri.Api.Models;

namespace Nutri.Api.Repositories;

public class UserRepository : IUserRepository
{
    private readonly IDriver _driver;
    public UserRepository(IDriver driver) => _driver = driver;

    public async Task<User?> GetByIdAsync(string id) =>
        (await Query("MATCH (u:User {id:$id}) RETURN u", new { id })).FirstOrDefault();

    public async Task<User?> GetByEmailAsync(string email) =>
        (await Query("MATCH (u:User {email:$email}) RETURN u", new { email })).FirstOrDefault();

    public Task<List<User>> GetAllAsync() =>
        Query("MATCH (u:User) RETURN u ORDER BY u.name", new { });

    public async Task CreateAsync(User user)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
     @"CREATE (u:User {id:$Id, email:$Email, name:$Name, passwordHash:$PasswordHash,
                      role:$Role, credentials:$Credentials, createdAt:datetime()})",
     new { user.Id, user.Email, user.Name, user.PasswordHash, user.Role, user.Credentials }));
    }

    public async Task UpdateProfileAsync(string id, UpdateProfileDto dto)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
            @"MATCH (u:User {id:$id})
              SET u.name = $Name, u.heightCm = $HeightCm, u.weightKg = $WeightKg,
                  u.birthYear = $BirthYear, u.gender = $Gender,
                  u.activityLevel = $ActivityLevel, u.dailyCalorieGoal = $DailyCalorieGoal",
            new
            {
                id,
                dto.Name,
                dto.HeightCm,
                dto.WeightKg,
                dto.BirthYear,
                dto.Gender,
                dto.ActivityLevel,
                dto.DailyCalorieGoal
            }));
    }

    public async Task SetAvatarAsync(string id, string url)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
            "MATCH (u:User {id:$id}) SET u.avatarUrl = $url", new { id, url }));
    }

    public async Task SetRoleAsync(string id, string role)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
            "MATCH (u:User {id:$id}) SET u.role = $role", new { id, role }));
    }

    public async Task<CountsDto> GetCountsAsync()
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(@"
            RETURN COUNT { MATCH (u:User) } AS users,
                   COUNT { MATCH (u:User) WHERE u.role = 'Nutritionist' } AS nutri,
                   COUNT { MATCH (u:User) WHERE u.role = 'PendingNutritionist' } AS pending,
                   COUNT { MATCH (u:User) WHERE u.blocked = true } AS blocked,
                   COUNT { MATCH (f:Food) } AS foods");
            var r = (await cursor.ToListAsync()).First();
            return new CountsDto(r["users"].As<long>(), r["nutri"].As<long>(), r["pending"].As<long>(),
                                 r["blocked"].As<long>(), r["foods"].As<long>());
        });
    }

    public async Task<PagedResult<User>> SearchAsync(string q, string role, int page, int pageSize)
    {
        const string where = @"WHERE ($q = '' OR toLower(u.name) CONTAINS toLower($q) OR toLower(u.email) CONTAINS toLower($q))
                             AND ($role = '' OR coalesce(u.role,'User') = $role)";

        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var countCursor = await tx.RunAsync($"MATCH (u:User) {where} RETURN count(u) AS n", new { q, role });
            var total = (await countCursor.SingleAsync())["n"].As<long>();

            var cursor = await tx.RunAsync(
                $@"MATCH (u:User) {where}
               RETURN u ORDER BY toLower(u.name), u.id
               SKIP $skip LIMIT $limit",
                new { q, role, skip = (page - 1) * pageSize, limit = pageSize });
            var records = await cursor.ToListAsync();

            return new PagedResult<User>(
                records.Select(r => Map(r["u"].As<INode>())).ToList(), total, page, pageSize);
        });
    }
    public async Task SetBlockedAsync(string id, bool blocked)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(async tx =>
        {
            await tx.RunAsync("MATCH (u:User {id:$id}) SET u.blocked = $blocked", new { id, blocked });
        });
    }

    public async Task DeleteAsync(string id)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(async tx =>
        {
            await tx.RunAsync("MATCH (u:User {id:$id}) DETACH DELETE u", new { id });
        });
    }

    public Task<List<string>> GetGoalsAsync(string userId) =>
        Names("MATCH (:User {id:$userId})-[:HAS_GOAL]->(x:Goal) RETURN x.name AS name ORDER BY name", userId);

    public Task<List<string>> GetAllergensAsync(string userId) =>
        Names("MATCH (:User {id:$userId})-[:ALLERGIC_TO]->(x:Allergen) RETURN x.name AS name ORDER BY name", userId);

    public Task SetGoalsAsync(string userId, IEnumerable<string> names) =>
        SetRelations(userId, "HAS_GOAL", "Goal", names);

    public Task SetAllergensAsync(string userId, IEnumerable<string> names) =>
        SetRelations(userId, "ALLERGIC_TO", "Allergen", names);

    private async Task SetRelations(string userId, string relType, string label, IEnumerable<string> names)
    {
        var cypher = $@"MATCH (u:User {{id:$userId}})
                        OPTIONAL MATCH (u)-[r:{relType}]->()
                        DELETE r
                        WITH DISTINCT u
                        UNWIND $names AS name
                        MATCH (x:{label} {{name:name}})
                        MERGE (u)-[:{relType}]->(x)";
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(cypher, new { userId, names = names.ToList() }));
    }

    private async Task<List<string>> Names(string cypher, string userId)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(cypher, new { userId });
            var records = await cursor.ToListAsync();
            return records.Select(r => r["name"].As<string>()).ToList();
        });
    }

    private async Task<List<User>> Query(string cypher, object parameters)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(cypher, parameters);
            var records = await cursor.ToListAsync();
            return records.Select(r => Map(r["u"].As<INode>())).ToList();
        });
    }

    private static User Map(INode n) => new()
    {
        Id = n["id"].As<string>(),
        Email = n["email"].As<string>(),
        Name = n["name"].As<string>(),
        PasswordHash = n["passwordHash"].As<string>(),
        Role = Str(n, "role") ?? Roles.User,
        AvatarUrl = Str(n, "avatarUrl"),
        HeightCm = Dbl(n, "heightCm"),
        WeightKg = Dbl(n, "weightKg"),
        BirthYear = (int?)Dbl(n, "birthYear"),
        Gender = Str(n, "gender"),
        ActivityLevel = Str(n, "activityLevel"),
        DailyCalorieGoal = (int?)Dbl(n, "dailyCalorieGoal"),
        Credentials = Str(n, "credentials"),
        Blocked = n.Properties.TryGetValue("blocked", out var b) && b is bool bb && bb
    };

    public async Task UpdatePasswordAsync(string id, string passwordHash)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
            "MATCH (u:User {id:$id}) SET u.passwordHash = $passwordHash", new { id, passwordHash }));
    }

    public async Task UpdateEmailAsync(string id, string email)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
            "MATCH (u:User {id:$id}) SET u.email = $email", new { id, email }));
    }
    private static string? Str(INode n, string key) =>
        n.Properties.TryGetValue(key, out var v) ? v as string : null;

    private static double? Dbl(INode n, string key) =>
        n.Properties.TryGetValue(key, out var v) && v is not null ? Convert.ToDouble(v) : null;

public async Task<List<string>> GetIdsAsync(string role)
{
    await using var session = _driver.AsyncSession();
    return await session.ExecuteReadAsync(async tx =>
    {
        var c = await tx.RunAsync(
            @"MATCH (u:User)
              WHERE ($role = '' OR coalesce(u.role,'User') = $role) AND coalesce(u.blocked,false) = false
              RETURN u.id AS id", new { role });
        return (await c.ToListAsync()).Select(r => r["id"].As<string>()).ToList();
    });
}
}