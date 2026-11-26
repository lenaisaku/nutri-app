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
[Route("api/recipes")]
public class RecipesController : ApiBase
{
    private readonly IRecipeRepository _repo;
    private readonly IRecipeService _service;

    public RecipesController(IRecipeRepository repo, IRecipeService service)
    {
        _repo = repo;
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Search(
         [FromQuery] string q = "", [FromQuery] bool mine = false, [FromQuery] bool safeOnly = false, [FromQuery] string goal = "",
         [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var me = User.GetUserId();
        return Ok(await _repo.SearchAsync(me, q.Trim(), mine ? me : "", safeOnly, goal,
    Math.Max(page, 1), Math.Clamp(pageSize, 1, 50)));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> Get(string id)
    {
        var r = await _repo.GetAsync(User.GetUserId(), id);
        return r is null ? NotFound() : Ok(r);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Create(SaveRecipeDto dto)
    {
        var (id, error) = await _service.CreateAsync(User.GetUserId(), dto);
        return error is null ? Ok(new { id }) : Fail(error);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Update(string id, SaveRecipeDto dto) =>
        Done(await _service.UpdateAsync(User.GetUserId(), User.IsInRole(Roles.Admin), id, dto));

    [HttpDelete("{id}")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Delete(string id) =>
        Done(await _service.DeleteAsync(User.GetUserId(), User.IsInRole(Roles.Admin), id));
}