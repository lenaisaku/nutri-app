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

    private static string Key(string token) => $"session:{token}";

    public async Task<string> CreateAsync(string userId)
    {
        var token = Guid.NewGuid().ToString("N");
        await _db.StringSetAsync(Key(token), userId, Ttl);
        return token;
    }

    public async Task<string?> GetUserIdAsync(string token)
    {
        var value = await _db.StringGetAsync(Key(token));
        if (value.IsNullOrEmpty) return null;
        await _db.KeyExpireAsync(Key(token), Ttl); // sliding expiration
        return value.ToString();
    }

    public Task DeleteAsync(string token) => _db.KeyDeleteAsync(Key(token));
}