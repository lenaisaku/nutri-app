using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class AdminService : IAdminService
{
    private readonly IUserRepository _users;
    private readonly ISessionService _sessions;
    private readonly IAuditService _audit;
    private readonly IWebHostEnvironment _env;
    private readonly INotificationService _notify;
    public AdminService(IUserRepository users, ISessionService sessions, IAuditService audit, IWebHostEnvironment env, INotificationService notify)
    {
        _users = users;
        _sessions = sessions;
        _audit = audit;
        _env = env;
        _notify = notify;
    }

    public async Task<string?> ChangeRoleAsync(string actorId, string userId, string role)
    {
        if (!Roles.Assignable.Contains(role)) return "Nepoznata uloga";
        if (userId == actorId) return "Ne možeš menjati sopstvenu ulogu";
        var user = await _users.GetByIdAsync(userId);
        if (user is null) return "Korisnik ne postoji";

        await _users.SetRoleAsync(userId, role);
        await _sessions.SetRoleAsync(userId, role);
        await _audit.LogAsync(actorId, "ROLE_CHANGE", user.Email, $"{user.Role} -> {role}");
        return null;
    }

    public Task<string?> ApproveNutritionistAsync(string actorId, string userId) =>
        Decide(actorId, userId, Roles.Nutritionist, "NUTRITIONIST_APPROVED");

    public Task<string?> RejectNutritionistAsync(string actorId, string userId) =>
        Decide(actorId, userId, Roles.User, "NUTRITIONIST_REJECTED");

    private async Task<string?> Decide(string actorId, string userId, string newRole, string action)
    {
        var user = await _users.GetByIdAsync(userId);
        if (user is null || user.Role != Roles.PendingNutritionist) return "Nema zahteva na čekanju";

        await _users.SetRoleAsync(userId, newRole);
        await _sessions.SetRoleAsync(userId, newRole);
        await _audit.LogAsync(actorId, action, user.Email);
        await _notify.SendAsync(userId, "advisor",
    newRole == Roles.Nutritionist ? "Nalog odobren" : "Nalog nije odobren",
    newRole == Roles.Nutritionist ? "Administrator je odobrio tvoj nalog nutricioniste." : "Zahtev za nalog nutricioniste je odbijen.",
    "/");
        return null;
    }

    public async Task<string?> SetBlockedAsync(string actorId, string userId, bool blocked)
    {
        var (user, error) = await CheckTarget(actorId, userId);
        if (user is null) return error;

        await _users.SetBlockedAsync(userId, blocked);
        if (blocked) await _sessions.RevokeAllAsync(userId);   // odmah odjavljen sa svih uredjaja
        await _audit.LogAsync(actorId, blocked ? "USER_BLOCKED" : "USER_UNBLOCKED", user.Email);
        return null;
    }

    public async Task<string?> DeleteUserAsync(string actorId, string userId)
    {
        var (user, error) = await CheckTarget(actorId, userId);
        if (user is null) return error;

        await _sessions.RevokeAllAsync(userId);
        await _users.DeleteAsync(userId);
        await _notify.ClearAsync(userId);
        if (!string.IsNullOrEmpty(user.AvatarUrl))
        {
            var file = Path.Combine(_env.ContentRootPath, "uploads", "avatars", Path.GetFileName(user.AvatarUrl));
            if (File.Exists(file)) File.Delete(file);
        }

        await _audit.LogAsync(actorId, "USER_DELETED", user.Email, user.Name);
        return null;
    }

    private async Task<(User? user, string? error)> CheckTarget(string actorId, string userId)
    {
        if (userId == actorId) return (null, "Ne možeš to uraditi sa sopstvenim nalogom");
        var user = await _users.GetByIdAsync(userId);
        if (user is null) return (null, "Korisnik ne postoji");
        if (user.Role == Roles.Admin) return (null, "Prvo spusti ulogu administratoru, pa tek onda blokiraj ili obriši nalog");
        return (user, null);
    }
}