using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record NotificationDto(string Id, string Type, string Title, string Body, string? Link,
    DateTimeOffset Time, bool Read, string? FromId = null);
public record NotificationsDto(List<NotificationDto> Items, int Unread);

public record SendMessageDto([Required, MinLength(1), MaxLength(1000)] string Text);

public record AnnouncementDto(
    [Required, MinLength(2), MaxLength(80)] string Title,
    [Required, MinLength(2), MaxLength(500)] string Body,
    string? Role);   

public record EventGroupDto(string Name, int Consumers, int Pending, long? Lag);
public record RecentEventDto(string Id, DateTimeOffset Time, string UserId, string Date, string FoodId);
public record EventMonitorDto(long StreamLength, List<EventGroupDto> Groups,
    long Processed, long Failed, long NotificationsSent, List<RecentEventDto> Recent);

public record SessionDto(string UserId, string Name, string Email, string Role, int Sessions, long MinutesLeft);
public record SessionsOverviewDto(int Total, int Users, Dictionary<string, int> ByRole, List<SessionDto> Items);