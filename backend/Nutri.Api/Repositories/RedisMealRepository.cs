using Nutri.Api.Dtos;
using StackExchange.Redis;

namespace Nutri.Api.Repositories;

public class RedisMealRepository : IMealRepository
{
    private static readonly TimeSpan Ttl = TimeSpan.FromDays(120);
    private readonly IDatabase _db;

    public RedisMealRepository(IConnectionMultiplexer redis) => _db = redis.GetDatabase();

    private static string StreamKey(string userId, string date) => $"meals:{userId}:{date}";
    private static string HashKey(string userId, string date) => $"stats:{userId}:{date}";

    public async Task<MealEntryDto> AddAsync(string userId, string date, MealEntryDto meal)
    {
        var sk = StreamKey(userId, date);
        var hk = HashKey(userId, date);

        var tran = _db.CreateTransaction();
        var idTask = tran.StreamAddAsync(sk, new NameValueEntry[]
        {
            new("foodId", meal.FoodId),
            new("name", meal.Name),
            new("grams", meal.Grams),
            new("mealType", meal.MealType),
            new("calories", meal.Calories),
            new("protein", meal.Protein),
            new("carbs", meal.Carbs),
            new("fat", meal.Fat),
            new("source", meal.Source ?? "")
        });
        _ = tran.HashIncrementAsync(hk, "calories", meal.Calories);
        _ = tran.HashIncrementAsync(hk, "protein", meal.Protein);
        _ = tran.HashIncrementAsync(hk, "carbs", meal.Carbs);
        _ = tran.HashIncrementAsync(hk, "fat", meal.Fat);
        _ = tran.HashIncrementAsync(hk, "count", 1);
        _ = tran.KeyExpireAsync(sk, Ttl);
        _ = tran.KeyExpireAsync(hk, Ttl);

        await tran.ExecuteAsync();
        var id = await idTask;
        return meal with { Id = id.ToString() };
    }

    public async Task<DayDto> GetDayAsync(string userId, string date)
    {
        var streamTask = _db.StreamRangeAsync(StreamKey(userId, date));
        var hashTask = _db.HashGetAllAsync(HashKey(userId, date));
        await Task.WhenAll(streamTask, hashTask);

        var meals = streamTask.Result.Select(ToMeal).ToList();
        var stats = ToStats(date, hashTask.Result);
        return new DayDto(date, stats.Totals, stats.Count, meals);
    }

    public async Task<bool> DeleteAsync(string userId, string date, string entryId)
    {
        var sk = StreamKey(userId, date);
        var found = await _db.StreamRangeAsync(sk, entryId, entryId, 1);
        if (found.Length == 0) return false;

        var m = ToMeal(found[0]);
        var hk = HashKey(userId, date);

        var tran = _db.CreateTransaction();
        _ = tran.StreamDeleteAsync(sk, new RedisValue[] { entryId });
        _ = tran.HashIncrementAsync(hk, "calories", -m.Calories);
        _ = tran.HashIncrementAsync(hk, "protein", -m.Protein);
        _ = tran.HashIncrementAsync(hk, "carbs", -m.Carbs);
        _ = tran.HashIncrementAsync(hk, "fat", -m.Fat);
        _ = tran.HashIncrementAsync(hk, "count", -1);
        return await tran.ExecuteAsync();
    }

    public async Task<List<DayStatsDto>> GetRangeStatsAsync(string userId, IReadOnlyList<string> dates)
    {
        var batch = _db.CreateBatch();
        var tasks = dates.Select(d => batch.HashGetAllAsync(HashKey(userId, d))).ToList();
        batch.Execute();
        await Task.WhenAll(tasks);
        return dates.Select((d, i) => ToStats(d, tasks[i].Result)).ToList();
    }

    private static MealEntryDto ToMeal(StreamEntry e)
    {
        var f = e.Values.ToDictionary(v => v.Name.ToString(), v => v.Value);
        var source = f.TryGetValue("source", out var s) && !s.IsNullOrEmpty ? s.ToString() : null;
        return new MealEntryDto(
            e.Id.ToString(),
            f["foodId"].ToString(), f["name"].ToString(), (double)f["grams"], f["mealType"].ToString(),
            (double)f["calories"], (double)f["protein"], (double)f["carbs"], (double)f["fat"],
            source);
    }

    private static DayStatsDto ToStats(string date, HashEntry[] entries)
    {
        var h = entries.ToDictionary(x => x.Name.ToString(), x => (double)x.Value);
        double Get(string k) => Math.Round(Math.Max(h.GetValueOrDefault(k), 0), 1);
        return new DayStatsDto(
            date,
            new NutrientTotals(Get("calories"), Get("protein"), Get("carbs"), Get("fat")),
            (int)Math.Max(h.GetValueOrDefault("count"), 0));
    }
}