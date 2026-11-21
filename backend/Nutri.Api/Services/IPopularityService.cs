using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IPopularityService
{
    // povecava brojac i salje novu rang listu svim povezanim klijentima
    Task RecordAsync(string foodId, string name);
    Task<List<PopularFoodDto>> GetTopAsync(int count);
}
