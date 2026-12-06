using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.Staff)]
[Route("api/codebooks")]
public class CodebooksController : ControllerBase
{
    private readonly ILookupRepository _lookups;
    private readonly IAuditService _audit;

    public CodebooksController(ILookupRepository lookups, IAuditService audit)
    {
        _lookups = lookups;
        _audit = audit;
    }

    [HttpGet("{kind}")]
    public async Task<IActionResult> List(string kind)
    {
        var items = await _lookups.ListAsync(kind);
        return items is null ? NotFound() : Ok(items);
    }

    [HttpPost("{kind}")]
    public async Task<IActionResult> Add(string kind, LookupCreateDto dto)
    {
        var error = await _lookups.AddAsync(kind, dto.Name, dto.Nutrients, dto.CalorieAdjust);
        if (error is not null) return BadRequest(new { message = error });
        await _audit.LogAsync(User.GetUserId(), "LOOKUP_ADDED", dto.Name.Trim(), kind);
        return NoContent();
    }

    [HttpPut("{kind}/{name}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Rename(string kind, string name, LookupRenameDto dto)
    {
        var error = await _lookups.RenameAsync(kind, name, dto.Name);
        if (error is not null) return BadRequest(new { message = error });
        await _audit.LogAsync(User.GetUserId(), "LOOKUP_RENAMED", dto.Name.Trim(), $"{kind}: {name} -> {dto.Name.Trim()}");
        return NoContent();
    }


    [HttpPut("{kind}/{name}/nutrients")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> UpdateNutrients(string kind, string name, LookupNutrientsDto dto)
    {
        var error = await _lookups.UpdateNutrientsAsync(kind, name, dto.Nutrients);
        if (error is not null) return BadRequest(new { message = error });
        await _audit.LogAsync(User.GetUserId(), "LOOKUP_NUTRIENTS_UPDATED", name, kind);
        return NoContent();
    }

    [HttpPut("{kind}/{name}/calorie-adjust")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> UpdateCalorieAdjust(string kind, string name, LookupCalorieAdjustDto dto)
    {
        var error = await _lookups.UpdateCalorieAdjustAsync(kind, name, dto.Percent);
        if (error is not null) return BadRequest(new { message = error });
        await _audit.LogAsync(User.GetUserId(), "LOOKUP_ADJUST_UPDATED", name, $"{dto.Percent}%");
        return NoContent();
    }

    [HttpDelete("{kind}/{name}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(string kind, string name)
    {
        var error = await _lookups.DeleteAsync(kind, name);
        if (error is not null) return BadRequest(new { message = error });
        await _audit.LogAsync(User.GetUserId(), "LOOKUP_DELETED", name, kind);
        return NoContent();
    }
}