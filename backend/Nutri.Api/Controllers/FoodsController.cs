using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
}