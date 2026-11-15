using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record RegisterDto(
    [Required, MinLength(2)] string Name,
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password);

public record LoginDto(
    [Required, EmailAddress] string Email,
    [Required] string Password);

public record UserDto(string Id, string Name, string Email);