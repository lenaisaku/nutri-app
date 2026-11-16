using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record CreateFoodDto(
    [Required, MinLength(2)] string Name,
    [Range(0, 1000)] double CaloriesPer100g,
    string? Category,
    [Range(0, 100)] double Protein,
    [Range(0, 100)] double Carbs,
    [Range(0, 100)] double Fat,
    [Range(0, 100)] double Fiber,
    List<string>? Allergens);