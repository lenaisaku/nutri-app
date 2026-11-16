using Nutri.Api.Dtos;
using Nutri.Api.Models;

namespace Nutri.Api.Services;

public record LoginResult(User? User, string? Token, string? Error);

public interface IAuthService
{
    Task<User?> RegisterAsync(RegisterDto dto);   // null = email vec postoji
    Task<LoginResult?> LoginAsync(LoginDto dto);  // null = pogresni podaci
    Task<User?> GetUserAsync(string userId);
}