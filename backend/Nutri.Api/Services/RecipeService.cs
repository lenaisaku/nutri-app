using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class RecipeService : IRecipeService
{
    private readonly IRecipeRepository _repo;
    public RecipeService(IRecipeRepository repo) => _repo = repo;

    public Task<(string? Id, string? Error)> CreateAsync(string actorId, SaveRecipeDto dto) =>
        _repo.CreateAsync(actorId, dto);

    public async Task<string?> UpdateAsync(string actorId, bool isAdmin, string id, SaveRecipeDto dto) =>
        await Guard(actorId, isAdmin, id) ?? await _repo.UpdateAsync(id, dto);

    public async Task<string?> DeleteAsync(string actorId, bool isAdmin, string id) =>
        await Guard(actorId, isAdmin, id) ?? await _repo.DeleteAsync(id);

    private async Task<string?> Guard(string actorId, bool isAdmin, string id)
    {
        var r = await _repo.GetAsync(actorId, id);
        if (r is null) return Err.NotFound;
        return r.AuthorId == actorId || isAdmin ? null : Err.Forbidden;
    }
}