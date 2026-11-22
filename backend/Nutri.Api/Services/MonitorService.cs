using Nutri.Api.Dtos;
using Nutri.Api.Repositories;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class MonitorService : IMonitorService
{
    private readonly IConnectionMultiplexer _redis;
    private readonly IDatabase _db;
    private readonly IUserRepository _users;

    public MonitorService(IConnectionMultiplexer redis, IUserRepository users)
    {
        _redis = redis;
        _db = redis.GetDatabase();
        _users = users;
    }

    public async Task<EventMonitorDto> GetEventsAsync()
    {
        long length = 0;
        var groups = new List<EventGroupDto>();
        var recent = new List<RecentEventDto>();

        try
        {
            length = await _db.StreamLengthAsync(RedisEventPublisher.Stream);
            foreach (var g in await _db.StreamGroupInfoAsync(RedisEventPublisher.Stream))
                groups.Add(new EventGroupDto(g.Name, g.ConsumerCount, g.PendingMessageCount, g.Lag));

            var last = await _db.StreamRangeAsync(RedisEventPublisher.Stream, count: 10, messageOrder: Order.Descending);
            foreach (var e in last)
            {
                var f = e.Values.ToDictionary(v => v.Name.ToString(), v => v.Value.ToString());
                var ms = long.Parse(e.Id.ToString().Split('-')[0]);
                recent.Add(new RecentEventDto(e.Id.ToString(), DateTimeOffset.FromUnixTimeMilliseconds(ms),
                    f.GetValueOrDefault("userId", ""), f.GetValueOrDefault("date", ""), f.GetValueOrDefault("foodId", "")));
            }
        }
        catch (RedisServerException) { /* stream jos ne postoji */ }

        return new EventMonitorDto(length, groups,
            (long)await _db.StringGetAsync("mon:events:processed"),
            (long)await _db.StringGetAsync("mon:events:failed"),
            (long)await _db.StringGetAsync("mon:notifications:sent"),
            recent);
    }

    public async Task<SessionsOverviewDto> GetSessionsAsync()
    {
        var server = _redis.GetServer(_redis.GetEndPoints()[0]);
        var perUser = new Dictionary<string, (string Role, int Count, TimeSpan Ttl)>();
        var byRole = new Dictionary<string, int>();
        var total = 0;

        await foreach (var key in server.KeysAsync(pattern: "sess:*", pageSize: 500))
        {
            if (total >= 1000) break;
            var h = await _db.HashGetAsync(key, new RedisValue[] { "userId", "role" });
            if (h[0].IsNullOrEmpty) continue;
            var ttl = await _db.KeyTimeToLiveAsync(key) ?? TimeSpan.Zero;

            total++;
            var userId = h[0].ToString();
            var role = h[1].ToString();
            byRole[role] = byRole.GetValueOrDefault(role) + 1;
            perUser[userId] = perUser.TryGetValue(userId, out var cur)
                ? (role, cur.Count + 1, ttl > cur.Ttl ? ttl : cur.Ttl)
                : (role, 1, ttl);
        }

        var items = new List<SessionDto>();
        foreach (var (userId, v) in perUser)
        {
            var u = await _users.GetByIdAsync(userId);
            items.Add(new SessionDto(userId, u?.Name ?? "(obrisan nalog)", u?.Email ?? "",
                v.Role, v.Count, (long)v.Ttl.TotalMinutes));
        }

        return new SessionsOverviewDto(total, items.Count, byRole, items.OrderBy(i => i.Name).ToList());
    }
}