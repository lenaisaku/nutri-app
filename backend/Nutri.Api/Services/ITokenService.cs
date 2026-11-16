namespace Nutri.Api.Services;

public interface ITokenService
{
    Task<string> CreateAsync(string purpose, string payload, TimeSpan ttl);
    Task<string?> ConsumeAsync(string purpose, string token);   // jednokratno: cita i brise
    Task<bool> AllowAsync(string key, int max, TimeSpan window); // rate limit
}