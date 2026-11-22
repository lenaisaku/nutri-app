using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface INotificationService
{
    Task SendAsync(string userId, string type, string title, string body, string? link = null, string? fromId = null);    Task<int> SendManyAsync(IEnumerable<string> userIds, string type, string title, string body, string? link = null);
    Task<NotificationsDto> GetAsync(string userId);
    Task MarkAllReadAsync(string userId);
    Task ClearAsync(string userId);
}