using Nutri.Api.Dtos;
using Nutri.Api.Repositories;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class AuditService : IAuditService
{
    private const string Key = "audit:log";
    private readonly IDatabase _db;
    private readonly IUserRepository _users;

    public AuditService(IConnectionMultiplexer redis, IUserRepository users)
    {
        _db = redis.GetDatabase();
        _users = users;
    }

    public async Task LogAsync(string actorId, string action, string target, string? details = null)
    {
        try
        {
            var actor = await _users.GetByIdAsync(actorId);
            await _db.StreamAddAsync(Key, new[]
            {
                new NameValueEntry("actor", actor?.Email ?? actorId),
                new NameValueEntry("action", action),
                new NameValueEntry("target", target),
                new NameValueEntry("details", details ?? "")
            }, maxLength: 1000, useApproximateMaxLength: true);
        }
        catch
        {
        }
    }

    public async Task<List<AuditEntryDto>> GetRecentAsync(int count)
    {
        var entries = await _db.StreamRangeAsync(Key, count: count, messageOrder: Order.Descending);
        return entries.Select(e =>
        {
            var d = e.Values.ToDictionary(v => v.Name.ToString(), v => v.Value.ToString());
            var ms = long.Parse(e.Id.ToString().Split('-')[0]);   // ID streama pocinje vremenom u ms
            return new AuditEntryDto(
                e.Id.ToString(),
                DateTimeOffset.FromUnixTimeMilliseconds(ms),
                d.GetValueOrDefault("actor", ""),
                d.GetValueOrDefault("action", ""),
                d.GetValueOrDefault("target", ""),
                d.GetValueOrDefault("details", ""));
        }).ToList();
    }

    public async Task<PagedResult<AuditEntryDto>> GetPageAsync(int page, int pageSize)
    {
        var total = await _db.StreamLengthAsync(Key);
        var entries = await _db.StreamRangeAsync(Key, count: page * pageSize, messageOrder: Order.Descending);

        var items = entries.Skip((page - 1) * pageSize).Take(pageSize).Select(e =>
        {
            var d = e.Values.ToDictionary(v => v.Name.ToString(), v => v.Value.ToString());
            var ms = long.Parse(e.Id.ToString().Split('-')[0]);
            return new AuditEntryDto(
                e.Id.ToString(),
                DateTimeOffset.FromUnixTimeMilliseconds(ms),
                d.GetValueOrDefault("actor", ""),
                d.GetValueOrDefault("action", ""),
                d.GetValueOrDefault("target", ""),
                d.GetValueOrDefault("details", ""));
        }).ToList();

        return new PagedResult<AuditEntryDto>(items, total, page, pageSize);
    }
}