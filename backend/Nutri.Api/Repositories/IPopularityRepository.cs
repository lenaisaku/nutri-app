using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface IPopularityRepository
{
    Task IncrementAsync(string foodId, string name);
    Task<List<PopularFoodDto>> TopAsync(int count);
}
