using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record SimilarFoodDto(string Id, string Name, double CaloriesPer100g, double Score);
public record LinkSimilarDto([Required] string OtherId, [Range(0.1, 1.0)] double Score);

public record RecipeIngredientInput([Required] string FoodId, [Range(1, 5000)] double Grams);

public record SaveRecipeDto(
    [Required, MinLength(2), MaxLength(120)] string Name,
    [MaxLength(500)] string? Description,
    [MaxLength(4000)] string? Instructions,
    [Range(1, 50)] int Servings,
    [Required, MinLength(1)] List<RecipeIngredientInput> Ingredients,
    List<string>? Goals = null,
    List<string>? SafeFor = null);
public record RecipeIngredientDto(string FoodId, string Name, double Grams, double Calories);

public record RecipeListItemDto(
    string Id, string Name, string? Description, int Servings, string AuthorName,
    NutrientTotals PerServing, List<string> Allergens, bool ContainsMyAllergens, string? ImageUrl = null, List<string>? Goals = null, List<string>? SafeFor = null);

public record RecipeDetailDto(
    string Id, string Name, string? Description, string? Instructions, int Servings,
    string AuthorId, string AuthorName,
    NutrientTotals Total, NutrientTotals PerServing,
    List<string> Allergens, bool ContainsMyAllergens,
    List<RecipeIngredientDto> Ingredients, string? Image = null, List<string>? Goals = null, List<string>? SafeFor = null);

public record NutritionistCardDto(string Id, string Name, string? AvatarUrl, string? Credentials, long Clients);
public record MyAdvisorDto(string NutritionistId, string Name, string? AvatarUrl, string Status);
public record ClientDto(string Id, string Name, string Email, string? AvatarUrl, string Status);

public record PlanItemInput(
    [Range(1, 7)] int Day,
    [Required] string MealType,
    string? FoodId,
    string? RecipeId,
    [Range(0.1, 5000)] double Amount);

public record SavePlanDto(
    [Required, MinLength(2), MaxLength(120)] string Name,
    [MaxLength(1000)] string? Notes,
    [Required, MinLength(1)] List<PlanItemInput> Items,
    List<string>? Goals = null,
    List<string>? SafeFor = null);
public record PlanItemDto(
    int Day, string MealType, string? FoodId, string? RecipeId,
    string Name, double Amount, string Unit, double Calories, double Protein = 0, double Carbs = 0, double Fat = 0);

public record PlanListItemDto(string Id, string Name, long Items, long Clients, List<string>? Goals = null, List<string>? SafeFor = null);
public record PlanDetailDto(string Id, string Name, string? Notes, string AuthorName, List<PlanItemDto> Items, List<string>? Goals = null, List<string>? SafeFor = null);

public record AssignPlanDto([Required] string ClientId);

public record SaveNoteDto([MaxLength(2000)] string? Note);