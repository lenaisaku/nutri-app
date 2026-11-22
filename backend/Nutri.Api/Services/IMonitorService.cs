using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IMonitorService
{
    Task<EventMonitorDto> GetEventsAsync();
    Task<SessionsOverviewDto> GetSessionsAsync();
}