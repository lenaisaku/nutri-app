using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record AddMealDto(
    [Required] string FoodId,
    [Range(1, 5000)] double Grams,
    [Required] string MealType,   // breakfast / lunch / dinner / snack
    [Required] string Date);      // yyyy-MM-dd

public record NutrientTotals(double Calories, double Protein, double Carbs, double Fat);

public record MealEntryDto(
    string Id, string FoodId, string Name, double Grams, string MealType,
    double Calories, double Protein, double Carbs, double Fat);

public record DayDto(string Date, NutrientTotals Totals, int Count, List<MealEntryDto> Meals);

public record DayStatsDto(string Date, NutrientTotals Totals, int Count);
