using Microsoft.Extensions.Options;
using Nutri.Api.Configuration;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class SessionService : ISessionService
{
    public const string CookieName = "sid";
    private readonly IDatabase _db;
    public TimeSpan Ttl { get; }

    public SessionService(IConnectionMultiplexer redis, IOptions<SessionSettings> opt)
    {
        _db = redis.GetDatabase();
        Ttl = TimeSpan.FromHours(opt.Value.TtlHours);
    }

    private static string Key(string token) => $"sess:{token}";
    private static string UserKey(string userId) => $"user:{userId}:sessions";

    public async Task<string> CreateAsync(string userId, string role)
    {
        var token = Guid.NewGuid().ToString("N");
        await _db.HashSetAsync(Key(token), new[]
        {
            new HashEntry("userId", userId),
            new HashEntry("role", role)
        });
        await _db.KeyExpireAsync(Key(token), Ttl);
        await _db.SetAddAsync(UserKey(userId), token);
        await _db.KeyExpireAsync(UserKey(userId), TimeSpan.FromDays(7));
        return token;
    }

    public async Task<SessionInfo?> GetAsync(string token)
    {
        var entries = await _db.HashGetAllAsync(Key(token));
        if (entries.Length == 0) return null;

        var d = entries.ToDictionary(e => e.Name.ToString(), e => e.Value.ToString());
        await _db.KeyExpireAsync(Key(token), Ttl);   // sliding expiration
        return new SessionInfo(d["userId"], d["role"]);
    }

    public async Task DeleteAsync(string token)
    {
        var userId = await _db.HashGetAsync(Key(token), "userId");
        await _db.KeyDeleteAsync(Key(token));
        if (!userId.IsNullOrEmpty) await _db.SetRemoveAsync(UserKey(userId.ToString()), token);
    }

    public async Task SetRoleAsync(string userId, string role)
    {
        foreach (var t in await _db.SetMembersAsync(UserKey(userId)))
        {
            var token = t.ToString();
            if (await _db.KeyExistsAsync(Key(token)))
                await _db.HashSetAsync(Key(token), "role", role);
            else
                await _db.SetRemoveAsync(UserKey(userId), token);   // istekla sesija
        }
    }

    public async Task RevokeAllAsync(string userId, string? exceptToken = null)
    {
        foreach (var t in await _db.SetMembersAsync(UserKey(userId)))
        {
            var token = t.ToString();
            if (token == exceptToken) continue;
            await _db.KeyDeleteAsync(Key(token));
            await _db.SetRemoveAsync(UserKey(userId), token);
        }
    }
}