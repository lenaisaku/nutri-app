using StackExchange.Redis;

namespace Nutri.Api.Services;

public class RedisEventPublisher : IEventPublisher
{
    public const string Stream = "events:meals";
    private readonly IDatabase _db;
    public RedisEventPublisher(IConnectionMultiplexer redis) => _db = redis.GetDatabase();

    public Task PublishMealAsync(string userId, string date, string foodId) =>
        _db.StreamAddAsync(Stream, new NameValueEntry[]
        {
            new("userId", userId), new("date", date), new("foodId", foodId)
        }, maxLength: 10000, useApproximateMaxLength: true);
}