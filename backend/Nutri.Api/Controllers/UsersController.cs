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
[Route("api/users")]
public class UsersController : ControllerBase
{
    private readonly IUserRepository _users;
    private readonly IAdminService _admin;

    public UsersController(IUserRepository users, IAdminService admin)
    {
        _users = users;
        _admin = admin;
    }

    [HttpGet]
    public async Task<IActionResult> Search(
    [FromQuery] string q = "", [FromQuery] string role = "",
    [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);
        var res = await _users.SearchAsync(q.Trim(), role, page, pageSize);
        return Ok(new PagedResult<UserDto>(res.Items.Select(UserDto.From).ToList(), res.Total, res.Page, res.PageSize));
    }
    [HttpGet("stats")]
    public async Task<IActionResult> Stats() => Ok(await _users.GetCountsAsync());

    [HttpPut("{id}/role")]
    public async Task<IActionResult> ChangeRole(string id, ChangeRoleDto dto) =>
        Result(await _admin.ChangeRoleAsync(User.GetUserId(), id, dto.Role));

    [HttpPost("{id}/approve")]
    public async Task<IActionResult> Approve(string id) =>
        Result(await _admin.ApproveNutritionistAsync(User.GetUserId(), id));

    [HttpPost("{id}/reject")]
    public async Task<IActionResult> Reject(string id) =>
        Result(await _admin.RejectNutritionistAsync(User.GetUserId(), id));

    [HttpPost("{id}/block")]
    public async Task<IActionResult> Block(string id) =>
        Result(await _admin.SetBlockedAsync(User.GetUserId(), id, true));

    [HttpPost("{id}/unblock")]
    public async Task<IActionResult> Unblock(string id) =>
        Result(await _admin.SetBlockedAsync(User.GetUserId(), id, false));

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id) =>
        Result(await _admin.DeleteUserAsync(User.GetUserId(), id));

    private IActionResult Result(string? error) =>
        error is null ? NoContent() : BadRequest(new { message = error });
}