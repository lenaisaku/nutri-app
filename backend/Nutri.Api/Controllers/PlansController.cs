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
[Route("api/plans")]
public class PlansController : ApiBase
{
    private readonly IPlanService _service;
    private readonly IPlanRepository _repo;

    public PlansController(IPlanService service, IPlanRepository repo)
    {
        _service = service;
        _repo = repo;
    }

    [HttpGet]
    [Authorize(Roles = Roles.Nutritionist)]
    public async Task<IActionResult> List() => Ok(await _repo.ListAsync(User.GetUserId()));

    [HttpGet("mine")]
    public async Task<IActionResult> Mine() => Ok(await _service.MineAsync(User.GetUserId()));

    [HttpGet("{id}")]
    public async Task<IActionResult> Get(string id)
    {
        var (plan, error) = await _service.GetAsync(User.GetUserId(), id);
        return error is null ? Ok(plan) : Fail(error);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Nutritionist)]
    public async Task<IActionResult> Create(SavePlanDto dto)
    {
        var (id, error) = await _service.CreateAsync(User.GetUserId(), dto);
        return error is null ? Ok(new { id }) : Fail(error);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = Roles.Nutritionist)]
    public async Task<IActionResult> Update(string id, SavePlanDto dto) =>
        Done(await _service.UpdateAsync(User.GetUserId(), id, dto));

    [HttpDelete("{id}")]
    [Authorize(Roles = Roles.Nutritionist)]
    public async Task<IActionResult> Delete(string id) =>
        Done(await _service.DeleteAsync(User.GetUserId(), id));

    [HttpPost("{id}/assign")]
    [Authorize(Roles = Roles.Nutritionist)]
    public async Task<IActionResult> Assign(string id, AssignPlanDto dto) =>
        Done(await _service.AssignAsync(User.GetUserId(), id, dto.ClientId));

    [HttpDelete("{id}/assign/{clientId}")]
    [Authorize(Roles = Roles.Nutritionist)]
    public async Task<IActionResult> Unassign(string id, string clientId) =>
        Done(await _service.UnassignAsync(User.GetUserId(), id, clientId));
}