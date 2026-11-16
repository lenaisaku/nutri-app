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
    public async Task<IActionResult> GetAll() =>
        Ok((await _users.GetAllAsync()).Select(UserDto.From));

    [HttpGet("stats")]
    public async Task<IActionResult> Stats() => Ok(await _users.GetCountsAsync());

    [HttpPut("{id}/role")]
    public async Task<IActionResult> ChangeRole(string id, ChangeRoleDto dto) =>
        Result(await _admin.ChangeRoleAsync(User.GetUserId(), id, dto.Role));

    [HttpPost("{id}/approve")]
    public async Task<IActionResult> Approve(string id) =>
        Result(await _admin.ApproveNutritionistAsync(id));

    [HttpPost("{id}/reject")]
    public async Task<IActionResult> Reject(string id) =>
        Result(await _admin.RejectNutritionistAsync(id));

    private IActionResult Result(string? error) =>
        error is null ? NoContent() : BadRequest(new { message = error });
}