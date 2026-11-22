using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/messages")]
public class MessagesController : ApiBase
{
    private readonly IAdvisoryRepository _adv;
    private readonly IUserRepository _users;
    private readonly INotificationService _notify;
    private readonly ITokenService _limits;

    public MessagesController(IAdvisoryRepository adv, IUserRepository users,
        INotificationService notify, ITokenService limits)
    {
        _adv = adv;
        _users = users;
        _notify = notify;
        _limits = limits;
    }

    [HttpPost("to-client/{clientId}")]
    [Authorize(Roles = Roles.Nutritionist)]
    public async Task<IActionResult> ToClient(string clientId, SendMessageDto dto)
    {
        var me = User.GetUserId();
        if (!await _adv.IsActiveClientAsync(me, clientId)) return NotFound();
        return await Send(me, clientId, dto.Text, "/advisor");
    }

    [HttpPost("to-advisor")]
    [Authorize(Roles = Roles.User)]
    public async Task<IActionResult> ToAdvisor(SendMessageDto dto)
    {
        var me = User.GetUserId();
        var advisor = await _adv.GetAdvisorAsync(me);
        if (advisor is null || advisor.Status != "active")
            return BadRequest(new { message = "Nemaš aktivnog nutricionistu" });
        return await Send(me, advisor.NutritionistId, dto.Text, $"/clients/{me}");
    }

    [HttpPost("reply/{toId}")]
    public async Task<IActionResult> Reply(string toId, SendMessageDto dto)
    {
        var me = User.GetUserId();
        if (await _adv.IsActiveClientAsync(me, toId))        // ja sam nutricionista
            return await Send(me, toId, dto.Text, "/advisor");
        if (await _adv.IsActiveClientAsync(toId, me))        // ja sam klijent
            return await Send(me, toId, dto.Text, $"/clients/{me}");
        return NotFound();
    }

    private async Task<IActionResult> Send(string fromId, string toId, string text, string link)
    {
        text = text.Trim();
        if (text.Length == 0) return BadRequest(new { message = "Poruka je prazna" });
        if (!await _limits.AllowAsync($"msg:{fromId}", 30, TimeSpan.FromHours(1)))
            return BadRequest(new { message = "Previše poruka, pokušaj kasnije" });

        var from = await _users.GetByIdAsync(fromId);
        await _notify.SendAsync(toId, "message", $"Poruka od {from?.Name}", text, link, fromId);
        return NoContent();
    }
}