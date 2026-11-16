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
    private readonly IAccountService _account;
    public AuthController(IAuthService auth, ISessionService sessions, IAccountService account)
    {
        _auth = auth;
        _sessions = sessions;
        _account = account;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var user = await _auth.RegisterAsync(dto);
        if (user is null) return Conflict(new { message = "Email već postoji" });
        return Ok(UserDto.From(user));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var result = await _auth.LoginAsync(dto);
        if (result is null) return Unauthorized(new { message = "Pogrešan email ili lozinka" });
        if (result.Error is not null) return Unauthorized(new { message = result.Error });

        Response.Cookies.Append(SessionService.CookieName, result.Token!, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            MaxAge = _sessions.Ttl
        });
        return Ok(UserDto.From(result.User!));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var user = await _auth.GetUserAsync(User.GetUserId());
        return user is null ? Unauthorized() : Ok(UserDto.From(user));
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        if (Request.Cookies.TryGetValue(SessionService.CookieName, out var token))
            await _sessions.DeleteAsync(token);
        Response.Cookies.Delete(SessionService.CookieName);
        return Ok();
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordDto dto)
    {
        await _account.ForgotPasswordAsync(dto.Email);
        return Ok(new { message = "Ako nalog postoji, poslali smo link na email." });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordDto dto)
    {
        var error = await _account.ResetPasswordAsync(dto.Token, dto.NewPassword);
        return error is null ? Ok(new { message = "Lozinka je promenjena." }) : BadRequest(new { message = error });
    }

    [HttpPost("confirm-email")]
    public async Task<IActionResult> ConfirmEmail(ConfirmEmailDto dto)
    {
        var error = await _account.ConfirmEmailChangeAsync(dto.Token);
        return error is null ? Ok(new { message = "Email je promenjen." }) : BadRequest(new { message = error });
    }
}