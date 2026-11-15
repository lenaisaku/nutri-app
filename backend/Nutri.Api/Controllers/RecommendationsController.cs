using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Repositories;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/recommendations")]
public class RecommendationsController : ControllerBase
{
    private readonly IFoodRepository _foods;
    public RecommendationsController(IFoodRepository foods) => _foods = foods;

    [HttpGet]
    public async Task<IActionResult> Get() =>
        Ok(await _foods.GetRecommendationsAsync(User.GetUserId()));

    [HttpGet("alternatives/{foodId}")]
    public async Task<IActionResult> Alternatives(string foodId) =>
        Ok(await _foods.GetAlternativesAsync(User.GetUserId(), foodId));
}