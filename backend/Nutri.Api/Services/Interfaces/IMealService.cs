using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IMealService
{
    Task<(MealEntryDto? Entry, string? Error)> AddAsync(string userId, AddMealDto dto);
    Task<(DayDto? Day, string? Error)> GetDayAsync(string userId, string date);
    Task<bool> DeleteAsync(string userId, string date, string entryId);
    Task<(List<DayStatsDto>? Week, string? Error)> GetWeekAsync(string userId, string start);
}
