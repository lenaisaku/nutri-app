using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/popular")]
public class PopularController : ControllerBase
{
    private readonly IPopularityService _popular;
    public PopularController(IPopularityService popular) => _popular = popular;

    [HttpGet]
    public async Task<IActionResult> Top([FromQuery] int top = 10) => Ok(await _popular.GetTopAsync(top));
}
