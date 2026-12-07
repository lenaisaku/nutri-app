using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface IPlanRepository
{
    Task<List<PlanListItemDto>> ListAsync(string authorId);
    Task<List<PlanListItemDto>> ListAssignedToAsync(string authorId, string clientId);
    Task<PlanDetailDto?> GetAsync(string id);
    Task<string?> GetAuthorIdAsync(string id);
    Task<(string? Id, string? Error)> CreateAsync(string authorId, SavePlanDto dto);
    Task<string?> UpdateAsync(string id, SavePlanDto dto);
    Task DeleteAsync(string id);

    Task<bool> AssignAsync(string planId, string clientId);
    Task<bool> UnassignAsync(string planId, string clientId);
    Task<bool> IsAssignedAsync(string planId, string clientId);
    Task<List<string>> AssignedIdsAsync(string clientId);
}