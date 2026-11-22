using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using Nutri.Api.Dtos;
using Nutri.Api.Hubs;
using Nutri.Api.Models;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class NotificationRelay : BackgroundService
{
    private const string Prefix = "notify:";
    private readonly IConnectionMultiplexer _redis;
    private readonly IHubContext<LiveHub> _hub;
    private readonly ILogger<NotificationRelay> _log;

    public NotificationRelay(IConnectionMultiplexer redis, IHubContext<LiveHub> hub, ILogger<NotificationRelay> log)
    {
        _redis = redis;
        _hub = hub;
        _log = log;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var queue = await _redis.GetSubscriber().SubscribeAsync(RedisChannel.Pattern(Prefix + "*"));
        queue.OnMessage(async msg =>
        {
            try
            {
                var userId = msg.Channel.ToString()[Prefix.Length..];
                var n = JsonSerializer.Deserialize<NotificationDto>(msg.Message.ToString(), JsonOpts.Web);
                await _hub.Clients.User(userId).SendAsync("notification", n);
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "Prosledjivanje obavestenja nije uspelo");
            }
        });

        try { await Task.Delay(Timeout.Infinite, ct); } catch (OperationCanceledException) { }
        await queue.UnsubscribeAsync();
    }
}