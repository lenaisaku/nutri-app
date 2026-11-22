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

    // [HttpGet("lookups/{kind}")]
    // public async Task<IActionResult> List(string kind)
    // {
    //     var items = await _lookups.ListAsync(kind);
    //     return items is null ? NotFound() : Ok(items);
    // }

    // [HttpPost("lookups/{kind}")]
    // public async Task<IActionResult> Add(string kind, LookupCreateDto dto)
    // {
    //     var error = await _lookups.AddAsync(kind, dto.Name, dto.Nutrients);
    //     if (error is not null) return BadRequest(new { message = error });
    //     await _audit.LogAsync(User.GetUserId(), "LOOKUP_ADDED", dto.Name.Trim(), kind);
    //     return NoContent();
    // }

    // [HttpPut("lookups/{kind}/{name}")]
    // public async Task<IActionResult> Rename(string kind, string name, LookupRenameDto dto)
    // {
    //     var error = await _lookups.RenameAsync(kind, name, dto.Name);
    //     if (error is not null) return BadRequest(new { message = error });
    //     await _audit.LogAsync(User.GetUserId(), "LOOKUP_RENAMED", dto.Name.Trim(), $"{kind}: {name} -> {dto.Name.Trim()}");
    //     return NoContent();
    // }

    // [HttpDelete("lookups/{kind}/{name}")]
    // public async Task<IActionResult> Delete(string kind, string name)
    // {
    //     var error = await _lookups.DeleteAsync(kind, name);
    //     if (error is not null) return BadRequest(new { message = error });
    //     await _audit.LogAsync(User.GetUserId(), "LOOKUP_DELETED", name, kind);
    //     return NoContent();
    // }
}