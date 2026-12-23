using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface ISimilarFoodRepository
{
    Task<List<SimilarFoodDto>> GetAsync(string foodId);
    Task<List<SimilarFoodDto>> SuggestAsync(string foodId);                      
    Task<string?> UpsertAsync(string foodId, string otherId, double score);       
    Task<bool> DeleteAsync(string foodId, string otherId);
}