using Nutri.Api.Dtos;
using Nutri.Api.Models;

namespace Nutri.Api.Services;

public record LoginResult(User? User, string? Token, string? Error);

public interface IAuthService
{
    Task<User?> RegisterAsync(RegisterDto dto);   
    Task<LoginResult?> LoginAsync(LoginDto dto);  
    Task<User?> GetUserAsync(string userId);
}