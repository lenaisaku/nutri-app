using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Models;
using Nutri.Api.Repositories;
using Nutri.Api.Services;
using Nutri.Api.Dtos;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.Nutritionist)]
[Route("api/clients")]
public class ClientsController : ApiBase
{
    private const string DateFormat = "yyyy-MM-dd";

    private readonly IAdvisoryRepository _adv;
    private readonly IProfileService _profiles;
    private readonly IMealRepository _meals;
    private readonly IPlanRepository _plans;
    private readonly IUserRepository _users;
    private readonly IAuditService _audit;
    private readonly INotificationService _notify;

    public ClientsController(IAdvisoryRepository adv, IProfileService profiles,
        IMealRepository meals, IPlanRepository plans, IUserRepository users, IAuditService audit, INotificationService notify)
    {
        _adv = adv;
        _profiles = profiles;
        _meals = meals;
        _plans = plans;
        _users = users;
        _audit = audit;
        _notify = notify;
    }

    private Task<bool> IsMine(string clientId) => _adv.IsActiveClientAsync(User.GetUserId(), clientId);

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string status = "active") =>
        status is "active" or "pending"
            ? Ok(await _adv.ListClientsAsync(User.GetUserId(), status))
            : BadRequest(new { message = "status mora biti active ili pending" });

    [HttpPost("{id}/accept")]
    public async Task<IActionResult> Accept(string id)
    {
        if (!await _adv.RespondAsync(User.GetUserId(), id, true)) return NotFound();
        await _notify.SendAsync(id, "advisor", "Zahtev prihvaćen",
            "Nutricionista je prihvatio tvoj zahtev za saradnju.", "/advisor");
        return NoContent();
    }

    [HttpPost("{id}/reject")]
    public async Task<IActionResult> Reject(string id)
    {
        if (!await _adv.RespondAsync(User.GetUserId(), id, false)) return NotFound();
        await _notify.SendAsync(id, "advisor", "Zahtev odbijen",
            "Nutricionista trenutno ne može da prihvati tvoj zahtev. Izaberi drugog.", "/advisor");
        return NoContent();
    }
    [HttpDelete("{id}")]
    public async Task<IActionResult> Remove(string id) =>
        await _adv.RemoveAsync(User.GetUserId(), id) ? NoContent() : NotFound();

    [HttpGet("{id}/profile")]
    public async Task<IActionResult> Profile(string id)
    {
        if (!await IsMine(id)) return NotFound();
        var p = await _profiles.GetAsync(id);
        return p is null ? NotFound() : Ok(p);
    }

    [HttpGet("{id}/week")]
    public async Task<IActionResult> Week(string id, [FromQuery] string start)
    {
        if (!await IsMine(id)) return NotFound();
        if (!DateOnly.TryParseExact(start, DateFormat, out var d))
            return BadRequest(new { message = "Datum mora biti u formatu yyyy-MM-dd" });

        var dates = Enumerable.Range(0, 7).Select(i => d.AddDays(i).ToString(DateFormat)).ToList();
        return Ok(await _meals.GetRangeStatsAsync(id, dates));
    }

    [HttpGet("{id}/day")]
    public async Task<IActionResult> Day(string id, [FromQuery] string date)
    {
        if (!await IsMine(id)) return NotFound();
        if (!DateOnly.TryParseExact(date, DateFormat, out _))
            return BadRequest(new { message = "Datum mora biti u formatu yyyy-MM-dd" });
        return Ok(await _meals.GetDayAsync(id, date));
    }

    [HttpGet("{id}/plans")]
    public async Task<IActionResult> Plans(string id)
    {
        if (!await IsMine(id)) return NotFound();
        return Ok(await _plans.ListAssignedToAsync(User.GetUserId(), id));
    }

    [HttpGet("{id}/note")]
    public async Task<IActionResult> GetNote(string id)
    {
        if (!await IsMine(id)) return NotFound();
        return Ok(new { note = await _adv.GetNoteAsync(User.GetUserId(), id) });
    }

    [HttpPut("{id}/note")]
    public async Task<IActionResult> SaveNote(string id, SaveNoteDto dto)
    {
        if (!await IsMine(id)) return NotFound();
        var note = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim();
        await _adv.SetNoteAsync(User.GetUserId(), id, note);
        return NoContent();
    }

    [HttpPut("{id}/preferences")]
    public async Task<IActionResult> SavePreferences(string id, PreferencesDto dto)
    {
        if (!await IsMine(id)) return NotFound();
        await _users.SetGoalsAsync(id, dto.Goals);
        await _users.SetAllergensAsync(id, dto.Allergens);

        var client = await _users.GetByIdAsync(id);
        await _audit.LogAsync(User.GetUserId(), "CLIENT_PREFS_UPDATED", client?.Email ?? id,
            $"ciljevi: {dto.Goals.Count}, alergije: {dto.Allergens.Count}");
        return NoContent();
    }
}