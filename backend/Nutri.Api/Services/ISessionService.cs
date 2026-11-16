namespace Nutri.Api.Services;

public record SessionInfo(string UserId, string Role);

public interface ISessionService
{
    Task<string> CreateAsync(string userId, string role);
    Task<SessionInfo?> GetAsync(string token);
    Task DeleteAsync(string token);
    Task SetRoleAsync(string userId, string role);                       // azurira sve aktivne sesije
    Task RevokeAllAsync(string userId, string? exceptToken = null);      // odjavi sve (osim trenutne)
    TimeSpan Ttl { get; }
}