using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Dtos;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;
    private readonly ISessionService _sessions;

    public AuthController(IAuthService auth, ISessionService sessions)
    {
        _auth = auth;
        _sessions = sessions;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var user = await _auth.RegisterAsync(dto);
        if (user is null) return Conflict(new { message = "Email već postoji" });
        return Ok(new UserDto(user.Id, user.Name, user.Email));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var result = await _auth.LoginAsync(dto);
        if (result is null) return Unauthorized(new { message = "Pogrešan email ili lozinka" });

        Response.Cookies.Append(SessionService.CookieName, result.Token, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            MaxAge = _sessions.Ttl
        });
        return Ok(new UserDto(result.User.Id, result.User.Name, result.User.Email));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var user = await _auth.GetUserAsync(User.GetUserId());
        return user is null ? Unauthorized() : Ok(new UserDto(user.Id, user.Name, user.Email));
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        if (Request.Cookies.TryGetValue(SessionService.CookieName, out var token))
            await _sessions.DeleteAsync(token);
        Response.Cookies.Delete(SessionService.CookieName);
        return Ok();
    }
}