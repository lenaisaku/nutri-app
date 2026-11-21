using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface IMealRepository
{
    Task<MealEntryDto> AddAsync(string userId, string date, MealEntryDto meal);
    Task<DayDto> GetDayAsync(string userId, string date);
    Task<bool> DeleteAsync(string userId, string date, string entryId);
    Task<List<DayStatsDto>> GetRangeStatsAsync(string userId, IReadOnlyList<string> dates);
}