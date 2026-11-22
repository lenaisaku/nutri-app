using Nutri.Api.Repositories;
using StackExchange.Redis;

namespace Nutri.Api.Services;

public class MealEventsWorker : BackgroundService
{
    public const string Group = "notifier";
    private static readonly string Consumer = Environment.MachineName;

    private readonly IConnectionMultiplexer _redis;
    private readonly IServiceScopeFactory _scopes;
    private readonly ILogger<MealEventsWorker> _log;

    public MealEventsWorker(IConnectionMultiplexer redis, IServiceScopeFactory scopes, ILogger<MealEventsWorker> log)
    {
        _redis = redis;
        _scopes = scopes;
        _log = log;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var db = _redis.GetDatabase();
        try
        {
            await db.StreamCreateConsumerGroupAsync(RedisEventPublisher.Stream, Group, StreamPosition.NewMessages, true);
        }
        catch (RedisServerException ex) when (ex.Message.Contains("BUSYGROUP")) { }

        var recoverPending = true;   
        while (!ct.IsCancellationRequested)
        {
            try
            {
                var entries = await db.StreamReadGroupAsync(
                    RedisEventPublisher.Stream, Group, Consumer,
                    recoverPending ? StreamPosition.Beginning : StreamPosition.NewMessages, count: 20);
                recoverPending = false;

                if (entries.Length == 0)
                {
                    await Task.Delay(1000, ct).ContinueWith(_ => { });
                    continue;
                }

                foreach (var e in entries)
                {
                    try
                    {
                        await HandleAsync(e, db);
                        await db.StreamAcknowledgeAsync(RedisEventPublisher.Stream, Group, e.Id);
                        await db.StringIncrementAsync("mon:events:processed");
                    }
                    catch (Exception ex)
                    {
                        _log.LogWarning(ex, "Obrada dogadjaja {Id} nije uspela", e.Id);
                        await db.StringIncrementAsync("mon:events:failed");
                    }
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogError(ex, "Greska u citanju streama");
                await Task.Delay(3000, ct).ContinueWith(_ => { });
            }
        }
    }

    private async Task HandleAsync(StreamEntry e, IDatabase db)
    {
        var f = e.Values.ToDictionary(v => v.Name.ToString(), v => v.Value.ToString());
        var userId = f["userId"];
        var date = f["date"];

        if (!DateOnly.TryParseExact(date, "yyyy-MM-dd", out var d) ||
            Math.Abs(d.DayNumber - DateOnly.FromDateTime(DateTime.Now).DayNumber) > 1) return;

        using var scope = _scopes.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<IUserRepository>();
        var meals = scope.ServiceProvider.GetRequiredService<IMealRepository>();
        var notify = scope.ServiceProvider.GetRequiredService<INotificationService>();

        var goal = (await users.GetByIdAsync(userId))?.DailyCalorieGoal;
        if (goal is null or <= 0) return;

        var eaten = (await meals.GetDayAsync(userId, date)).Totals.Calories;

        Task<bool> Once(string kind) =>
            db.StringSetAsync($"mon:goal:{userId}:{date}:{kind}", "1", TimeSpan.FromDays(2), When.NotExists);

        if (eaten > goal * 1.1)
        {
            await Once("reached");   
            if (await Once("over"))
                await notify.SendAsync(userId, "over", "Prekoračen dnevni cilj",
                    $"Uneto je {Math.Round(eaten)} kcal, a cilj je {goal} kcal.", "/meals");
        }
        else if (eaten >= goal && await Once("reached"))
        {
            await notify.SendAsync(userId, "goal", "Dnevni cilj dostignut 🎯",
                $"Uneto je {Math.Round(eaten)} od {goal} kcal. Bravo!", "/meals");
        }
    }
}