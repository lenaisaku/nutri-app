using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/foods/{foodId}/similar")]
public class SimilarFoodsController : ApiBase
{
    private readonly ISimilarFoodRepository _similar;
    public SimilarFoodsController(ISimilarFoodRepository similar) => _similar = similar;

    [HttpGet]
    public async Task<IActionResult> Get(string foodId) => Ok(await _similar.GetAsync(foodId));

    [HttpGet("suggestions")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Suggestions(string foodId) => Ok(await _similar.SuggestAsync(foodId));

    [HttpPut]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Link(string foodId, LinkSimilarDto dto) =>
        Done(await _similar.UpsertAsync(foodId, dto.OtherId, dto.Score));

    [HttpDelete("{otherId}")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Unlink(string foodId, string otherId) =>
        await _similar.DeleteAsync(foodId, otherId) ? NoContent() : NotFound();
}