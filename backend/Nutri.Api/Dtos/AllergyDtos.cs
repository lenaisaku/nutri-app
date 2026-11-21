namespace Nutri.Api.Dtos;

public record AlternativeDto(string Id, string Name, double CaloriesPer100g, double Score);

public record AllergyCheckDto(
    string FoodId, bool HasConflict, List<string> Allergens, List<AlternativeDto> Alternatives);
