namespace Nutri.Api.Services;

public interface ISessionService
{
    Task<string> CreateAsync(string userId);
    Task<string?> GetUserIdAsync(string token);
    Task DeleteAsync(string token);
    TimeSpan Ttl { get; }
}