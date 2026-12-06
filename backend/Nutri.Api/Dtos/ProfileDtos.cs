using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record ProfileDto(
    string Id, string Name, string Email, string Role, string? AvatarUrl,
    double? HeightCm, double? WeightKg, int? BirthYear,
    string? Gender, string? ActivityLevel, int? DailyCalorieGoal,
    List<string> Goals, List<string> Allergens);

public record UpdateProfileDto(
    [Required, MinLength(2)] string Name,
    [Range(50, 260)] double? HeightCm,
    [Range(20, 400)] double? WeightKg,
    [Range(1900, 2015)] int? BirthYear,
    string? Gender,
    string? ActivityLevel,
    [Range(500, 10000)] int? DailyCalorieGoal);

public record PreferencesDto(List<string> Goals, List<string> Allergens);

public record LookupsDto(List<string> Goals, List<string> Allergens, List<string> Categories,
    Dictionary<string, int>? GoalAdjust = null);
public record ChangeRoleDto([Required] string Role);

public record CountsDto(long Users, long Nutritionists, long Pending, long Blocked, long Foods);