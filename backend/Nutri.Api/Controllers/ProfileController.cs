using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Dtos;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/profile")]
public class ProfileController : ControllerBase
{
    private readonly IProfileService _profile;
    private readonly IAccountService _account;

    public ProfileController(IProfileService profile, IAccountService account) 
    {
        _profile = profile;
        _account = account;
    }
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var p = await _profile.GetAsync(User.GetUserId());
        return p is null ? NotFound() : Ok(p);
    }

    [HttpPut]
    public async Task<IActionResult> Update(UpdateProfileDto dto) =>
        Ok(await _profile.UpdateAsync(User.GetUserId(), dto));

    [HttpPut("preferences")]
    public async Task<IActionResult> SavePreferences(PreferencesDto dto)
    {
        await _profile.SavePreferencesAsync(User.GetUserId(), dto);
        return NoContent();
    }

    [HttpPost("avatar")]
    [RequestSizeLimit(3_000_000)]
    public async Task<IActionResult> UploadAvatar(IFormFile file)
    {
        var url = await _profile.SaveAvatarAsync(User.GetUserId(), file);
        if (url is null)
            return BadRequest(new { message = "Slika mora biti JPG, PNG ili WEBP i do 2 MB" });
        return Ok(new { avatarUrl = url });
    }

    [HttpPut("password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordDto dto)
    {
        Request.Cookies.TryGetValue(SessionService.CookieName, out var token);
        var error = await _account.ChangePasswordAsync(User.GetUserId(), token, dto.CurrentPassword, dto.NewPassword);
        return error is null ? Ok(new { message = "Lozinka je promenjena." }) : BadRequest(new { message = error });
    }

    [HttpPost("email")]
    public async Task<IActionResult> ChangeEmail(ChangeEmailDto dto)
    {
        var error = await _account.RequestEmailChangeAsync(User.GetUserId(), dto.NewEmail, dto.Password);
        return error is null
            ? Ok(new { message = "Poslali smo link za potvrdu na novu adresu." })
            : BadRequest(new { message = error });
    }
}