using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Models;
using Nutri.Api.Repositories;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.Staff)]
public class ImagesController : ApiBase
{
    private readonly IImageRepository _images;
    private readonly IImageService _service;
    private readonly IRecipeRepository _recipes;

    public ImagesController(IImageRepository images, IImageService service, IRecipeRepository recipes)
    {
        _images = images;
        _service = service;
        _recipes = recipes;
    }

    [HttpPost("api/foods/{id}/image")]
    [RequestSizeLimit(3_000_000)]
    public Task<IActionResult> Food(string id, IFormFile file) => Save("foods", id, file);

    [HttpPost("api/recipes/{id}/image")]
    [RequestSizeLimit(3_000_000)]
    public async Task<IActionResult> Recipe(string id, IFormFile file)
    {
        var me = User.GetUserId();
        var recipe = await _recipes.GetAsync(me, id);
        if (recipe is null) return NotFound();
        if (recipe.AuthorId != me && !User.IsInRole(Roles.Admin)) return Fail(Err.Forbidden);
        return await Save("recipes", id, file);
    }

    private async Task<IActionResult> Save(string kind, string id, IFormFile file)
    {
        var (exists, old) = await _images.GetAsync(kind, id);
        if (!exists) return NotFound();

        var url = await _service.SaveAsync(kind, id, file, old);
        if (url is null)
            return BadRequest(new { message = "Slika mora biti JPG, PNG ili WEBP i do 2 MB" });

        await _images.SetAsync(kind, id, url);
        return Ok(new { imageUrl = url });
    }
}