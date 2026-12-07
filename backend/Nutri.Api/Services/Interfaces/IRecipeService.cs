using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IRecipeService
{
    Task<(string? Id, string? Error)> CreateAsync(string actorId, SaveRecipeDto dto);
    Task<string?> UpdateAsync(string actorId, bool isAdmin, string id, SaveRecipeDto dto);
    Task<string?> DeleteAsync(string actorId, bool isAdmin, string id);
}