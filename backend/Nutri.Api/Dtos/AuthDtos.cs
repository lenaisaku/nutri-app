using System.ComponentModel.DataAnnotations;
using Nutri.Api.Models;

namespace Nutri.Api.Dtos;

public record RegisterDto(
    [Required, MinLength(2)] string Name,
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password,
    bool IsNutritionist = false,
    [MaxLength(500)] string? Credentials = null);

public record UserDto(string Id, string Name, string Email, string Role, string? AvatarUrl, string? Credentials, bool Blocked)
{
    public static UserDto From(User u) => new(u.Id, u.Name, u.Email, u.Role, u.AvatarUrl, u.Credentials, u.Blocked);
}
public record LoginDto(
    [Required, EmailAddress] string Email,
    [Required] string Password);
