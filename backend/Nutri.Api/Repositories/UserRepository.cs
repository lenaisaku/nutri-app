using Neo4j.Driver;
using Nutri.Api.Models;

namespace Nutri.Api.Repositories;

public class UserRepository : IUserRepository
{
    private readonly IDriver _driver;
    public UserRepository(IDriver driver) => _driver = driver;

    private const string ReturnFields =
        "RETURN u.id AS id, u.email AS email, u.name AS name, u.passwordHash AS passwordHash";

    public Task<User?> GetByIdAsync(string id) =>
        QuerySingle($"MATCH (u:User {{id:$id}}) {ReturnFields}", new { id });

    public Task<User?> GetByEmailAsync(string email) =>
        QuerySingle($"MATCH (u:User {{email:$email}}) {ReturnFields}", new { email });

    public async Task CreateAsync(User user)
    {
        await using var session = _driver.AsyncSession();
        await session.ExecuteWriteAsync(tx => tx.RunAsync(
            "CREATE (u:User {id:$Id, email:$Email, name:$Name, passwordHash:$PasswordHash, createdAt:datetime()})",
            new { user.Id, user.Email, user.Name, user.PasswordHash }));
    }

    private async Task<User?> QuerySingle(string cypher, object parameters)
    {
        await using var session = _driver.AsyncSession();
        return await session.ExecuteReadAsync(async tx =>
        {
            var cursor = await tx.RunAsync(cypher, parameters);
            var records = await cursor.ToListAsync();
            var r = records.FirstOrDefault();
            return r is null ? null : new User(
                r["id"].As<string>(), r["email"].As<string>(),
                r["name"].As<string>(), r["passwordHash"].As<string>());
        });
    }
}