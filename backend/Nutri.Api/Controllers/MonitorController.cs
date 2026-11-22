using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/admin")]
public class MonitorController : ControllerBase
{
    private static readonly string[] TargetRoles = { "", Roles.User, Roles.Nutritionist };

    private readonly IMonitorService _monitor;
    private readonly ISessionService _sessions;
    private readonly INotificationService _notify;
    private readonly IUserRepository _users;
    private readonly IAuditService _audit;

    public MonitorController(IMonitorService monitor, ISessionService sessions,
        INotificationService notify, IUserRepository users, IAuditService audit)
    {
        _monitor = monitor;
        _sessions = sessions;
        _notify = notify;
        _users = users;
        _audit = audit;
    }

    [HttpGet("monitor/sessions")]
    public async Task<IActionResult> Sessions() => Ok(await _monitor.GetSessionsAsync());

    [HttpGet("monitor/events")]
    public async Task<IActionResult> Events() => Ok(await _monitor.GetEventsAsync());

    [HttpDelete("monitor/sessions/{userId}")]
    public async Task<IActionResult> Revoke(string userId)
    {
        if (userId == User.GetUserId()) return BadRequest(new { message = "Ne možeš odjaviti sopstvenu sesiju" });
        var user = await _users.GetByIdAsync(userId);
        await _sessions.RevokeAllAsync(userId);
        await _audit.LogAsync(User.GetUserId(), "SESSIONS_REVOKED", user?.Email ?? userId);
        return NoContent();
    }

    [HttpPost("announcements")]
    public async Task<IActionResult> Announce(AnnouncementDto dto)
    {
        var role = dto.Role ?? "";
        if (!TargetRoles.Contains(role)) return BadRequest(new { message = "Nepoznata ciljna grupa" });

        var ids = await _users.GetIdsAsync(role);
        var sent = await _notify.SendManyAsync(ids, "announcement", dto.Title.Trim(), dto.Body.Trim());
        await _audit.LogAsync(User.GetUserId(), "ANNOUNCEMENT_SENT", dto.Title.Trim(),
            $"{(role == "" ? "svi" : role)}: {sent}");
        return Ok(new { sent });
    }
}