using Microsoft.AspNetCore.SignalR;
using Nutri.Api.Dtos;
using Nutri.Api.Hubs;
using Nutri.Api.Models;
using Nutri.Api.Repositories;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class ChatService : IChatService
{
    private const string UnreadPrefix = "chat:unread:";
    private readonly IDatabase _db;
    private readonly IAdvisoryRepository _adv;
    private readonly IUserRepository _users;
    private readonly INotificationService _notify;
    private readonly ITokenService _limits;
    private readonly IHubContext<LiveHub> _hub;

    public ChatService(IConnectionMultiplexer redis, IAdvisoryRepository adv, IUserRepository users,
        INotificationService notify, ITokenService limits, IHubContext<LiveHub> hub)
    {
        _db = redis.GetDatabase();
        _adv = adv;
        _users = users;
        _notify = notify;
        _limits = limits;
        _hub = hub;
    }

    private static string Key(string a, string b) =>
        string.CompareOrdinal(a, b) < 0 ? $"chat:{a}:{b}" : $"chat:{b}:{a}";

    private async Task<bool> CanChat(string a, string b) =>
        await _adv.IsActiveClientAsync(a, b) || await _adv.IsActiveClientAsync(b, a);

    private static ChatMessageDto Map(StreamEntry e)
    {
        var f = e.Values.ToDictionary(v => v.Name.ToString(), v => v.Value.ToString());
        var ms = long.Parse(e.Id.ToString().Split('-')[0]);
        return new ChatMessageDto(e.Id.ToString(), f["from"], f["text"], DateTimeOffset.FromUnixTimeMilliseconds(ms));
    }

    public async Task<List<ChatPartnerDto>> GetPartnersAsync(string me, bool isNutritionist)
    {
        var partners = new List<(string Id, string Name, string? Avatar, string Role)>();
        if (isNutritionist)
        {
            foreach (var c in await _adv.ListClientsAsync(me, "active"))
                partners.Add((c.Id, c.Name, c.AvatarUrl, Roles.User));
        }
        else if (await _adv.GetAdvisorAsync(me) is { Status: "active" } a)
        {
            partners.Add((a.NutritionistId, a.Name, a.AvatarUrl, Roles.Nutritionist));
        }

        var unread = (await _db.HashGetAllAsync(UnreadPrefix + me))
            .ToDictionary(x => x.Name.ToString(), x => (int)x.Value);

        var result = new List<ChatPartnerDto>();
        foreach (var p in partners)
        {
            var last = (await _db.StreamRangeAsync(Key(me, p.Id), count: 1, messageOrder: Order.Descending))
                .Select(Map).FirstOrDefault();
            result.Add(new ChatPartnerDto(p.Id, p.Name, p.Avatar, p.Role,
                unread.GetValueOrDefault(p.Id), last?.Text, last?.Time));
        }
        return result.OrderByDescending(r => r.LastTime ?? DateTimeOffset.MinValue).ThenBy(r => r.Name).ToList();
    }

    public async Task<(List<ChatMessageDto>? Value, string? Error)> GetMessagesAsync(string me, string other)
    {
        if (!await CanChat(me, other)) return (null, Err.NotFound);
        var entries = await _db.StreamRangeAsync(Key(me, other), count: 100, messageOrder: Order.Descending);
        await MarkReadAsync(me, other);
        return (entries.Select(Map).Reverse().ToList(), null);
    }

    public async Task<(ChatMessageDto? Value, string? Error)> SendAsync(string from, string to, string text)
    {
        text = text.Trim();
        if (text.Length == 0) return (null, "Poruka je prazna");
        if (!await CanChat(from, to)) return (null, Err.NotFound);
        if (!await _limits.AllowAsync($"chat:{from}", 60, TimeSpan.FromHours(1)))
            return (null, "Previše poruka, pokušaj kasnije");

        var key = Key(from, to);
        var id = await _db.StreamAddAsync(key,
            new NameValueEntry[] { new("from", from), new("text", text) },
            maxLength: 500, useApproximateMaxLength: true);
        await _db.KeyExpireAsync(key, TimeSpan.FromDays(180));

        var ms = long.Parse(id.ToString().Split('-')[0]);
        var dto = new ChatMessageDto(id.ToString(), from, text, DateTimeOffset.FromUnixTimeMilliseconds(ms));

        var unread = await _db.HashIncrementAsync(UnreadPrefix + to, from, 1);
        await _hub.Clients.User(to).SendAsync("chatMessage", dto);

        if (unread == 1)
        {
            var sender = await _users.GetByIdAsync(from);
            await _notify.SendAsync(to, "message", $"Nova poruka od {sender?.Name}", text, $"/chat/{from}", from);
        }
        return (dto, null);
    }

    public Task MarkReadAsync(string me, string other) => _db.HashDeleteAsync(UnreadPrefix + me, other);

    public async Task<int> TotalUnreadAsync(string me) =>
        (await _db.HashValuesAsync(UnreadPrefix + me)).Sum(v => (int)v);
}