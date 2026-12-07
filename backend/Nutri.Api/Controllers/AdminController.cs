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
public class AdminController : ControllerBase
{
    private readonly ILookupRepository _lookups;
    private readonly IAuditService _audit;

    public AdminController(ILookupRepository lookups, IAuditService audit)
    {
        _lookups = lookups;
        _audit = audit;
    }
    [HttpGet("audit")]
    public async Task<IActionResult> Audit([FromQuery] int page = 1, [FromQuery] int pageSize = 15) =>
        Ok(await _audit.GetPageAsync(Math.Max(page, 1), Math.Clamp(pageSize, 1, 50)));
}