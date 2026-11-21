using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface IAdvisoryRepository
{
    Task<PagedResult<NutritionistCardDto>> ListNutritionistsAsync(string q, int page, int pageSize);
    Task<MyAdvisorDto?> GetAdvisorAsync(string clientId);
    Task<string?> RequestAsync(string nutritionistId, string clientId);   

    Task<List<ClientDto>> ListClientsAsync(string nutritionistId, string status);
    Task<bool> RespondAsync(string nutritionistId, string clientId, bool accept);
    Task<bool> RemoveAsync(string nutritionistId, string clientId);      
    Task<bool> IsActiveClientAsync(string nutritionistId, string clientId);

    Task<string?> GetNoteAsync(string nutritionistId, string clientId);
Task SetNoteAsync(string nutritionistId, string clientId, string? note);
}