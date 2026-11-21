using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/foods")]
public class AllergyController : ControllerBase
{
    private readonly IAllergyService _allergy;
    public AllergyController(IAllergyService allergy) => _allergy = allergy;

    // GET api/foods/{foodId}/allergy-check
    [HttpGet("{foodId}/allergy-check")]
    public async Task<IActionResult> Check(string foodId) =>
        Ok(await _allergy.CheckAsync(User.GetUserId(), foodId));
}
