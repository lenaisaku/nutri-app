namespace Nutri.Api.Services;

public interface IAdminService
{
    Task<string?> ChangeRoleAsync(string actorId, string userId, string role);
    Task<string?> ApproveNutritionistAsync(string userId);
    Task<string?> RejectNutritionistAsync(string userId);
}