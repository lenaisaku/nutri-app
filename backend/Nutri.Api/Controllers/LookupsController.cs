using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Repositories;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/lookups")]
public class LookupsController : ControllerBase
{
    private readonly ILookupRepository _lookups;
    public LookupsController(ILookupRepository lookups) => _lookups = lookups;

    [HttpGet]
    public async Task<IActionResult> Get() => Ok(await _lookups.GetAllAsync());
}