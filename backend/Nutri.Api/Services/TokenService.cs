using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class TokenService : ITokenService
{
    private readonly IDatabase _db;
    public TokenService(IConnectionMultiplexer redis) => _db = redis.GetDatabase();

    private static string Key(string purpose, string token) =>
        $"tok:{purpose}:{Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)))}";

    public async Task<string> CreateAsync(string purpose, string payload, TimeSpan ttl)
    {
        var token = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        await _db.StringSetAsync(Key(purpose, token), payload, ttl);
        return token;
    }

    public async Task<string?> ConsumeAsync(string purpose, string token)
    {
        var value = await _db.StringGetDeleteAsync(Key(purpose, token));   // atomicno GETDEL
        return value.IsNullOrEmpty ? null : value.ToString();
    }

    public async Task<bool> AllowAsync(string key, int max, TimeSpan window)
    {
        var k = $"rate:{key}";
        var n = await _db.StringIncrementAsync(k);
        if (n == 1) await _db.KeyExpireAsync(k, window);
        return n <= max;
    }
}