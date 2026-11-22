using System.Text.Json;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class NotificationService : INotificationService
{
    private const int Max = 50;
    private readonly IDatabase _db;
    public NotificationService(IConnectionMultiplexer redis) => _db = redis.GetDatabase();

    private static string ListKey(string id) => $"notif:{id}";
    private static string ReadKey(string id) => $"notif:{id}:readAt";

    public async Task SendAsync(string userId, string type, string title, string body, string? link = null, string? fromId = null)
    {
        var n = new NotificationDto(Guid.NewGuid().ToString("N"), type, title, body, link,
        DateTimeOffset.UtcNow, false, fromId);
        var json = JsonSerializer.Serialize(n, JsonOpts.Web);

        await _db.ListLeftPushAsync(ListKey(userId), json);
        await _db.ListTrimAsync(ListKey(userId), 0, Max - 1);
        await _db.KeyExpireAsync(ListKey(userId), TimeSpan.FromDays(90));
        await _db.StringIncrementAsync("mon:notifications:sent");

        await _db.PublishAsync(RedisChannel.Literal($"notify:{userId}"), json);
    }

    public async Task<int> SendManyAsync(IEnumerable<string> userIds, string type, string title, string body, string? link = null)
    {
        var count = 0;
        foreach (var id in userIds)
        {
            await SendAsync(id, type, title, body, link);
            count++;
        }
        return count;
    }

    public async Task<NotificationsDto> GetAsync(string userId)
    {
        var raw = await _db.ListRangeAsync(ListKey(userId), 0, Max - 1);
        var readAt = (long)await _db.StringGetAsync(ReadKey(userId));   // null = 0

        var items = raw
            .Select(r => JsonSerializer.Deserialize<NotificationDto>(r.ToString(), JsonOpts.Web)!)
            .Select(n => n with { Read = n.Time.ToUnixTimeMilliseconds() <= readAt })
            .ToList();
        return new NotificationsDto(items, items.Count(i => !i.Read));
    }

    public Task MarkAllReadAsync(string userId) =>
        _db.StringSetAsync(ReadKey(userId), DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());

    public async Task ClearAsync(string userId)
    {
        await _db.KeyDeleteAsync(ListKey(userId));
        await _db.KeyDeleteAsync(ReadKey(userId));
    }
}