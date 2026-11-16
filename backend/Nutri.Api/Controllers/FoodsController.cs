using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/foods")]
public class FoodsController : ControllerBase
{
    private readonly IFoodRepository _foods;
    public FoodsController(IFoodRepository foods) => _foods = foods;

    [HttpGet]
    public async Task<IActionResult> Search([FromQuery] string q = "") =>
        Ok(await _foods.SearchAsync(q));

    [HttpPost]
    [Authorize(Roles = Roles.Staff)]            
    public async Task<IActionResult> Create(CreateFoodDto dto) =>
        Ok(await _foods.CreateAsync(dto));

    [HttpDelete("{id}")]
    [Authorize(Roles = Roles.Admin)]           
    public async Task<IActionResult> Delete(string id)
    {
        await _foods.DeleteAsync(id);
        return NoContent();
    }
}