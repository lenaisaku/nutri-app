using System.Security.Claims;

namespace Nutri.Api.Auth;

public static class ClaimsExtensions
{
    public static string GetUserId(this ClaimsPrincipal user) =>
        user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Korisnik nije prijavljen");
}