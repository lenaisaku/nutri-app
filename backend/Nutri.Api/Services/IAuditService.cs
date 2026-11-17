using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IAuditService
{
    Task LogAsync(string actorId, string action, string target, string? details = null);
    Task<List<AuditEntryDto>> GetRecentAsync(int count);

    Task<PagedResult<AuditEntryDto>> GetPageAsync(int page, int pageSize);
}