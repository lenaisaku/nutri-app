using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface IRecipeRepository
{
    Task<PagedResult<RecipeListItemDto>> SearchAsync(
        string userId, string q, string authorId, bool safeOnly, string goal, int page, int pageSize);
    Task<RecipeDetailDto?> GetAsync(string userId, string id);
    Task<(string? Id, string? Error)> CreateAsync(string authorId, SaveRecipeDto dto);
    Task<string?> UpdateAsync(string id, SaveRecipeDto dto);
    Task<string?> DeleteAsync(string id);
    Task<long> FoodUsageAsync(string foodId);  
}