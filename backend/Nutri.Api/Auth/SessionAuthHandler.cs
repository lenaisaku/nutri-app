using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using Nutri.Api.Services;

namespace Nutri.Api.Auth;

public class SessionAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string Scheme = "Session";
    private readonly ISessionService _sessions;

    public SessionAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger, UrlEncoder encoder,
        ISessionService sessions) : base(options, logger, encoder)
    {
        _sessions = sessions;
    }

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Cookies.TryGetValue(SessionService.CookieName, out var token))
            return AuthenticateResult.NoResult();

        var session = await _sessions.GetAsync(token);
        if (session is null) return AuthenticateResult.Fail("Nevazeca sesija");

        var identity = new ClaimsIdentity(new[]
        {
        new Claim(ClaimTypes.NameIdentifier, session.UserId),
        new Claim(ClaimTypes.Role, session.Role)
    }, Scheme);

        return AuthenticateResult.Success(
            new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme));
    }
}