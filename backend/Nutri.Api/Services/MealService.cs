using System.Globalization;
using Nutri.Api.Dtos;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class MealService : IMealService
{
    private static readonly string[] MealTypes = { "breakfast", "lunch", "dinner", "snack" };
    private const string DateFormat = "yyyy-MM-dd";
    private const int MaxDaysBack = 120;   // isto kao TTL u Redisu

    private readonly IMealRepository _meals;
    private readonly IFoodRepository _foods;
    private readonly IPopularityService _popularity;
    private readonly ILogger<MealService> _log;
    private readonly IEventPublisher _events;
    public MealService(IMealRepository meals, IFoodRepository foods,
        IPopularityService popularity, ILogger<MealService> log, IEventPublisher events)
    {
        _meals = meals;
        _foods = foods;
        _popularity = popularity;
        _log = log;
        _events = events;
    }

    public async Task<(MealEntryDto?, string?)> AddAsync(string userId, AddMealDto dto)
    {
        if (!MealTypes.Contains(dto.MealType)) return (null, "Nepoznat tip obroka.");
        if (!TryParseDate(dto.Date, out var date, out var error)) return (null, error);

        var food = await _foods.GetByIdAsync(dto.FoodId);
        if (food is null) return (null, "Namirnica ne postoji.");

        var k = dto.Grams / 100.0;
        double R(double v) => Math.Round(v * k, 1);

        var entry = new MealEntryDto(
            "", food.Id, food.Name, dto.Grams, dto.MealType,
            R(food.CaloriesPer100g), R(food.Protein), R(food.Carbs), R(food.Fat), Source: string.IsNullOrWhiteSpace(dto.Source) ? null : dto.Source.Trim());

        var dateStr = Format(date);
        var saved = await _meals.AddAsync(userId, dateStr, entry);
        await _events.PublishMealAsync(userId, dto.Date, dto.FoodId);
        try
        {
            await _popularity.RecordAsync(food.Id, food.Name);

        }
        catch (Exception ex)
        {
            _log.LogWarning(ex, "Greska u rang listi nakon unosa obroka");
        }

        return (saved, null);
    }

    public async Task<(DayDto?, string?)> GetDayAsync(string userId, string date)
    {
        if (!TryParseDate(date, out var d, out var error)) return (null, error);
        return (await _meals.GetDayAsync(userId, Format(d)), null);
    }

    public Task<bool> DeleteAsync(string userId, string date, string entryId) =>
        TryParseDate(date, out var d, out _)
            ? _meals.DeleteAsync(userId, Format(d), entryId)
            : Task.FromResult(false);

    public async Task<(List<DayStatsDto>?, string?)> GetWeekAsync(string userId, string start)
    {
        if (!DateOnly.TryParseExact(start, DateFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out var any))
            return (null, "Datum nije u formatu yyyy-MM-dd.");

        // uvek vraca ponedeljak-nedelja, bez obzira koji dan je prosledjen
        var monday = any.AddDays(-(((int)any.DayOfWeek + 6) % 7));
        var dates = Enumerable.Range(0, 7).Select(i => Format(monday.AddDays(i))).ToList();
        return (await _meals.GetRangeStatsAsync(userId, dates), null);
    }

    private static bool TryParseDate(string s, out DateOnly date, out string? error)
    {
        error = null;
        if (!DateOnly.TryParseExact(s, DateFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out date))
        {
            error = "Datum nije u formatu yyyy-MM-dd.";
            return false;
        }
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (date > today.AddDays(1) || date < today.AddDays(-MaxDaysBack))
        {
            error = "Datum je van dozvoljenog opsega.";
            return false;
        }
        return true;
    }

    private static string Format(DateOnly d) => d.ToString(DateFormat, CultureInfo.InvariantCulture);
}
