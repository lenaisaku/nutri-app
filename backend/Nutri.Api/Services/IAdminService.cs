namespace Nutri.Api.Services;

public interface IAdminService
{
    Task<string?> ChangeRoleAsync(string actorId, string userId, string role);
    Task<string?> ApproveNutritionistAsync(string actorId, string userId);
    Task<string?> RejectNutritionistAsync(string actorId, string userId);
    Task<string?> SetBlockedAsync(string actorId, string userId, bool blocked);
    Task<string?> DeleteUserAsync(string actorId, string userId);
}