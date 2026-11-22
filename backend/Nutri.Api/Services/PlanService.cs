using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class PlanService : IPlanService
{
    private readonly IPlanRepository _plans;
    private readonly IAdvisoryRepository _adv;
    private readonly INotificationService _notify;
    public PlanService(IPlanRepository plans, IAdvisoryRepository adv, INotificationService notify)
    {
        _plans = plans;
        _adv = adv;
        _notify = notify;
    }

    public async Task<(PlanDetailDto? Value, string? Error)> GetAsync(string userId, string id)
    {
        var author = await _plans.GetAuthorIdAsync(id);
        var allowed = author == userId || await _plans.IsAssignedAsync(id, userId);
        if (!allowed) return (null, Err.NotFound);   // ne odajemo da plan postoji

        var plan = await _plans.GetAsync(id);
        return plan is null ? (null, Err.NotFound) : (plan, null);
    }

    public async Task<List<PlanDetailDto>> MineAsync(string userId)
    {
        var result = new List<PlanDetailDto>();
        foreach (var id in await _plans.AssignedIdsAsync(userId))
            if (await _plans.GetAsync(id) is { } plan) result.Add(plan);
        return result;
    }

    public async Task<(string? Id, string? Error)> CreateAsync(string authorId, SavePlanDto dto)
    {
        var error = Validate(dto);
        return error is null ? await _plans.CreateAsync(authorId, dto) : (null, error);
    }

    public async Task<string?> UpdateAsync(string authorId, string id, SavePlanDto dto) =>
        await Owner(authorId, id) ?? Validate(dto) ?? await _plans.UpdateAsync(id, dto);

    public async Task<string?> DeleteAsync(string authorId, string id)
    {
        var guard = await Owner(authorId, id);
        if (guard is not null) return guard;
        await _plans.DeleteAsync(id);
        return null;
    }

    public async Task<string?> AssignAsync(string authorId, string id, string clientId)
    {
        var guard = await Owner(authorId, id);
        if (guard is not null) return guard;
        if (!await _plans.AssignAsync(id, clientId)) return Err.NotFound;
await _notify.SendAsync(clientId, "plan", "Novi plan ishrane", "Nutricionista ti je dodelio plan ishrane.", "/my-plans");
return null;
    }

    public async Task<string?> UnassignAsync(string authorId, string id, string clientId) =>
        await Owner(authorId, id) ?? (await _plans.UnassignAsync(id, clientId) ? null : Err.NotFound);

    private async Task<string?> Owner(string authorId, string id)
    {
        var author = await _plans.GetAuthorIdAsync(id);
        if (author is null) return Err.NotFound;
        return author == authorId ? null : Err.Forbidden;
    }

    private static string? Validate(SavePlanDto dto)
    {
        foreach (var i in dto.Items)
        {
            if (!PlanMealTypes.All.Contains(i.MealType)) return "Nepoznat tip obroka";
            if (string.IsNullOrWhiteSpace(i.FoodId) == string.IsNullOrWhiteSpace(i.RecipeId))
                return "Svaka stavka mora imati ili namirnicu ili recept";
        }
        return null;
    }
}