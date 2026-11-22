using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Neo4j.Driver;
using Nutri.Api.Auth;
using Nutri.Api.Models;
using Nutri.Api.Repositories;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.User)]
[Route("api/advisor")]
public class AdvisorController : ApiBase
{
    private readonly IAdvisoryRepository _adv;
    private readonly INotificationService _notify;
    private readonly IUserRepository _users;
    public AdvisorController(IAdvisoryRepository adv, INotificationService notify, IUserRepository users)
    {
        _adv = adv;
        _notify = notify;
        _users = users;
    }

    [HttpGet("nutritionists")]
    public async Task<IActionResult> List([FromQuery] string q = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 9) =>
        Ok(await _adv.ListNutritionistsAsync(q.Trim(), Math.Max(page, 1), Math.Clamp(pageSize, 1, 50)));

    [HttpGet("me")]
    public async Task<IActionResult> Me() => Ok(await _adv.GetAdvisorAsync(User.GetUserId()));

    [HttpPost("request/{nutritionistId}")]
    public async Task<IActionResult> Request(string nutritionistId)
    {
        var me = User.GetUserId();
        var error = await _adv.RequestAsync(nutritionistId, me);
        if (error is not null) return Fail(error);
        var name = (await _users.GetByIdAsync(me))?.Name;
        await _notify.SendAsync(nutritionistId, "advisor", "Novi zahtev za saradnju",
            $"{name} želi da te izabere za nutricionistu.", "/clients");
        return NoContent();
    }

    [HttpDelete("me")]
    public async Task<IActionResult> Leave()
    {
        var me = User.GetUserId();
        var advisor = await _adv.GetAdvisorAsync(me);
        if (advisor is null) return NotFound();
        await _adv.RemoveAsync(advisor.NutritionistId, me);
        return NoContent();
    }
}