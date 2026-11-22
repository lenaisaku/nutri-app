namespace Nutri.Api.Services;

public interface IEventPublisher
{
    Task PublishMealAsync(string userId, string date, string foodId);
}