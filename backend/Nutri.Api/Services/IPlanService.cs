using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IPlanService
{
    Task<(PlanDetailDto? Value, string? Error)> GetAsync(string userId, string id);
    Task<List<PlanDetailDto>> MineAsync(string userId);
    Task<(string? Id, string? Error)> CreateAsync(string authorId, SavePlanDto dto);
    Task<string?> UpdateAsync(string authorId, string id, SavePlanDto dto);
    Task<string?> DeleteAsync(string authorId, string id);
    Task<string?> AssignAsync(string authorId, string id, string clientId);
    Task<string?> UnassignAsync(string authorId, string id, string clientId);
}