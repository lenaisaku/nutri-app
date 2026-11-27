using Microsoft.Extensions.Options;
using Nutri.Api.Configuration;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class AccountService : IAccountService
{
    private static readonly TimeSpan ResetTtl = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan EmailTtl = TimeSpan.FromHours(1);

    private readonly IUserRepository _users;
    private readonly ISessionService _sessions;
    private readonly ITokenService _tokens;
    private readonly IEmailService _email;
    private readonly string _front;

    public AccountService(IUserRepository users, ISessionService sessions, ITokenService tokens,
        IEmailService email, IOptions<EmailSettings> opt)
    {
        _users = users;
        _sessions = sessions;
        _tokens = tokens;
        _email = email;
        _front = opt.Value.FrontendUrl.TrimEnd('/');
    }

    private static string Norm(string email) => email.Trim().ToLowerInvariant();

    public async Task ForgotPasswordAsync(string email)
    {
        email = Norm(email);
        if (!await _tokens.AllowAsync($"forgot:{email}", 3, TimeSpan.FromHours(1))) return;

        var user = await _users.GetByEmailAsync(email);
        if (user is null) return;   

        var token = await _tokens.CreateAsync("pwreset", user.Id, ResetTtl);
        var link = $"{_front}/reset-password?token={token}";
        await _email.SendAsync(user.Email, "Resetovanje lozinke - NutriApp",
            $"<p>Zdravo, {System.Net.WebUtility.HtmlEncode(user.Name)}.</p>" +
            $"<p>Za novu lozinku kliknite ovde (link važi 30 minuta):</p>" +
            $"<p><a href=\"{link}\">Postavi novu lozinku</a></p>" +
            "<p>Ako niste tražili reset, ignorišite ovu poruku.</p>");
    }

    public async Task<string?> ResetPasswordAsync(string token, string newPassword)
    {
        var userId = await _tokens.ConsumeAsync("pwreset", token);
        if (userId is null) return "Link je nevažeći ili je istekao";

        await _users.UpdatePasswordAsync(userId, BCrypt.Net.BCrypt.HashPassword(newPassword));
        await _sessions.RevokeAllAsync(userId);   // svi uredjaji se odjavljuju
        return null;
    }

    public async Task<string?> ChangePasswordAsync(string userId, string? currentToken,
        string currentPassword, string newPassword)
    {
        var user = await _users.GetByIdAsync(userId);
        if (user is null) return "Korisnik ne postoji";
        if (!BCrypt.Net.BCrypt.Verify(currentPassword, user.PasswordHash))
            return "Trenutna lozinka nije tačna";

        await _users.UpdatePasswordAsync(userId, BCrypt.Net.BCrypt.HashPassword(newPassword));
        await _sessions.RevokeAllAsync(userId, exceptToken: currentToken);   // ostali uredjaji van
        return null;
    }

    public async Task<string?> RequestEmailChangeAsync(string userId, string newEmail, string password)
    {
        if (!await _tokens.AllowAsync($"emailchange:{userId}", 5, TimeSpan.FromHours(1)))
            return "Previše pokušaja, pokušaj kasnije";

        var user = await _users.GetByIdAsync(userId);
        if (user is null) return "Korisnik ne postoji";
        if (!BCrypt.Net.BCrypt.Verify(password, user.PasswordHash)) return "Lozinka nije tačna";

        newEmail = Norm(newEmail);
        if (newEmail == user.Email) return "To je već tvoj email";
        if (await _users.GetByEmailAsync(newEmail) is not null) return "Email je već u upotrebi";

        var token = await _tokens.CreateAsync("emailchange", $"{userId}|{newEmail}", EmailTtl);
        var link = $"{_front}/confirm-email?token={token}";
        await _email.SendAsync(newEmail, "Potvrdi novi email - NutriApp",
            "<p>Za potvrdu nove email adrese klikni ovde (link važi 1 sat):</p>" +
            $"<p><a href=\"{link}\">Potvrdi email</a></p>");
        return null;
    }

    public async Task<string?> ConfirmEmailChangeAsync(string token)
    {
        var payload = await _tokens.ConsumeAsync("emailchange", token);
        if (payload is null) return "Link je nevažeći ili je istekao";

        var parts = payload.Split('|', 2);
        var userId = parts[0];
        var newEmail = parts[1];

        if (await _users.GetByEmailAsync(newEmail) is not null) return "Email je u međuvremenu zauzet";
        await _users.UpdateEmailAsync(userId, newEmail);
        return null;
    }
}