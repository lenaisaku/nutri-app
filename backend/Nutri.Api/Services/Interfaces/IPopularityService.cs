using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IPopularityService
{
    Task RecordAsync(string foodId, string name);
    Task<List<PopularFoodDto>> GetTopAsync(int count);
}
