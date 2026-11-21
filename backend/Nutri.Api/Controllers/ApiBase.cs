using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Models;

namespace Nutri.Api.Controllers;

public abstract class ApiBase : ControllerBase
{
    protected IActionResult Fail(string error) => error switch
    {
        Err.NotFound => NotFound(new { message = error }),
        Err.Forbidden => StatusCode(403, new { message = error }),
        _ => BadRequest(new { message = error })
    };

    protected IActionResult Done(string? error) => error is null ? NoContent() : Fail(error);
}