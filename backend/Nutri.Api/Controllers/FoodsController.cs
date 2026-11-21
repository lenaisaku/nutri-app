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
[Route("api/foods")]
public class FoodsController : ControllerBase
{
    private readonly IFoodRepository _foods;
    private readonly IAuditService _audit;
    private readonly IRecipeRepository _recipes;
    public FoodsController(IFoodRepository foods, IAuditService audit, IRecipeRepository recipe)
    {
        _foods = foods;
        _audit = audit;
        _recipes = recipe;
    }

    [HttpGet]
    public async Task<IActionResult> Search(
    [FromQuery] string q = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);
        return Ok(await _foods.SearchPagedAsync(q.Trim(), page, pageSize));
    }

    [HttpGet("{id}")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Get(string id)
    {
        var food = await _foods.GetByIdAsync(id);
        return food is null ? NotFound() : Ok(food);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Create(CreateFoodDto dto)
    {
        var food = await _foods.CreateAsync(dto);
        await _audit.LogAsync(User.GetUserId(), "FOOD_CREATED", food.Name);
        return Ok(food);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Update(string id, CreateFoodDto dto)
    {
        if (!await _foods.UpdateAsync(id, dto)) return NotFound();
        await _audit.LogAsync(User.GetUserId(), "FOOD_UPDATED", dto.Name);
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(string id)
    {
        var used = await _recipes.FoodUsageAsync(id);
        if (used > 0)
            return BadRequest(new { message = $"Namirnica se koristi u receptima ili planovima ({used}) i ne može da se obriše" });
        var food = await _foods.GetByIdAsync(id);
        if (food is null) return NotFound();
        await _foods.DeleteAsync(id);
        await _audit.LogAsync(User.GetUserId(), "FOOD_DELETED", food.Name);
        return NoContent();
    }
}