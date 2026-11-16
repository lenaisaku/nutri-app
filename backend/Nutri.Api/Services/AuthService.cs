using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly ISessionService _sessions;

    public AuthService(IUserRepository users, ISessionService sessions)
    {
        _users = users;
        _sessions = sessions;
    }

    public async Task<User?> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        if (await _users.GetByEmailAsync(email) is not null) return null;

        var user = new User
        {
            Id = Guid.NewGuid().ToString(),
            Email = email,
            Name = dto.Name.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = dto.IsNutritionist ? Roles.PendingNutritionist : Roles.User,
            Credentials = dto.IsNutritionist ? dto.Credentials?.Trim() : null
        };
        await _users.CreateAsync(user);
        return user;
    }

    public async Task<LoginResult?> LoginAsync(LoginDto dto)
    {
        var user = await _users.GetByEmailAsync(dto.Email.Trim().ToLowerInvariant());
        if (user is null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return null;


        if (user.Blocked)
            return new LoginResult(null, null, "Tvoj nalog je blokiran. Obrati se administratoru.");

        var token = await _sessions.CreateAsync(user.Id, user.Role);
        return new LoginResult(user, token, null);
    }

    public Task<User?> GetUserAsync(string userId) => _users.GetByIdAsync(userId);
}