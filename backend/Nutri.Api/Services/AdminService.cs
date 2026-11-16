using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class AdminService : IAdminService
{
    private readonly IUserRepository _users;
    private readonly ISessionService _sessions;

    public AdminService(IUserRepository users, ISessionService sessions)
    {
        _users = users;
        _sessions = sessions;
    }

    public async Task<string?> ChangeRoleAsync(string actorId, string userId, string role)
    {
        if (!Roles.Assignable.Contains(role)) return "Nepoznata uloga";
        if (userId == actorId) return "Ne možeš menjati sopstvenu ulogu";
        if (await _users.GetByIdAsync(userId) is null) return "Korisnik ne postoji";
        return await Apply(userId, role);
    }

    public Task<string?> ApproveNutritionistAsync(string userId) => Decide(userId, Roles.Nutritionist);
    public Task<string?> RejectNutritionistAsync(string userId) => Decide(userId, Roles.User);

    private async Task<string?> Decide(string userId, string newRole)
    {
        var user = await _users.GetByIdAsync(userId);
        if (user is null || user.Role != Roles.PendingNutritionist) return "Nema zahteva na čekanju";
        return await Apply(userId, newRole);
    }

    private async Task<string?> Apply(string userId, string role)
    {
        await _users.SetRoleAsync(userId, role);
        await _sessions.SetRoleAsync(userId, role);
        return null;
    }
}