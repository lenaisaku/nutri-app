using Nutri.Api.Dtos;
using StackExchange.Redis;

namespace Nutri.Api.Repositories;

// Sorted set: clan = foodId, score = koliko puta je namirnica uneta u obrok.
// Hash cuva nazive da rang lista ne mora da ide u Neo4j.
public class RedisPopularityRepository : IPopularityRepository
{
    private const string ZKey = "popular:foods";
    private const string NamesKey = "popular:names";
    private readonly IDatabase _db;

    public RedisPopularityRepository(IConnectionMultiplexer redis) => _db = redis.GetDatabase();

    public async Task IncrementAsync(string foodId, string name)
    {
        var tran = _db.CreateTransaction();
        _ = tran.SortedSetIncrementAsync(ZKey, foodId, 1);
        _ = tran.HashSetAsync(NamesKey, foodId, name);
        await tran.ExecuteAsync();
    }

    public async Task<List<PopularFoodDto>> TopAsync(int count)
    {
        var top = await _db.SortedSetRangeByRankWithScoresAsync(ZKey, 0, count - 1, Order.Descending);
        if (top.Length == 0) return new();

        var names = await _db.HashGetAsync(NamesKey, top.Select(t => t.Element).ToArray());
        return top.Select((t, i) => new PopularFoodDto(
            t.Element.ToString(),
            names[i].IsNullOrEmpty ? t.Element.ToString() : names[i].ToString(),
            (long)t.Score)).ToList();
    }
}
