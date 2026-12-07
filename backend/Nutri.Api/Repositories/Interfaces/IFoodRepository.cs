using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public record FoodDto(string Id, string Name, double CaloriesPer100g, string? ImageUrl = null);
public record RecommendationDto(string Name, double Score);


public interface IFoodRepository
{
    Task<List<FoodDto>> SearchAsync(string query);
    Task<List<RecommendationDto>> GetRecommendationsAsync(string userId);
    Task<List<RecommendationDto>> GetAlternativesAsync(string userId, string foodId);
    Task<FoodDto> CreateAsync(CreateFoodDto dto);   
    Task DeleteAsync(string id);      
    
    Task<FoodDetailDto?> GetByIdAsync(string id);
    Task<bool> UpdateAsync(string id, CreateFoodDto dto);             
    Task<PagedResult<FoodDto>> SearchPagedAsync(string query, int page, int pageSize);

}