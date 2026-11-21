using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.User)]
[Route("api/advisor")]
public class AdvisorController : ApiBase
{
    private readonly IAdvisoryRepository _adv;
    public AdvisorController(IAdvisoryRepository adv) => _adv = adv;

    [HttpGet("nutritionists")]
    public async Task<IActionResult> List([FromQuery] string q = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 9) =>
        Ok(await _adv.ListNutritionistsAsync(q.Trim(), Math.Max(page, 1), Math.Clamp(pageSize, 1, 50)));

    [HttpGet("me")]
    public async Task<IActionResult> Me() => Ok(await _adv.GetAdvisorAsync(User.GetUserId()));

    [HttpPost("request/{nutritionistId}")]
    public async Task<IActionResult> Request(string nutritionistId) =>
        Done(await _adv.RequestAsync(nutritionistId, User.GetUserId()));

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