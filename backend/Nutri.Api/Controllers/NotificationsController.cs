using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/notifications")]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _n;
    public NotificationsController(INotificationService n) => _n = n;

    [HttpGet]
    public async Task<IActionResult> Get() => Ok(await _n.GetAsync(User.GetUserId()));

    [HttpPost("read")]
    public async Task<IActionResult> Read()
    {
        await _n.MarkAllReadAsync(User.GetUserId());
        return NoContent();
    }

    [HttpDelete]
    public async Task<IActionResult> Clear()
    {
        await _n.ClearAsync(User.GetUserId());
        return NoContent();
    }
}