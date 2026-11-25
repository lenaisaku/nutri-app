using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record ChatMessageDto(string Id, string FromId, string Text, DateTimeOffset Time);
public record ChatPartnerDto(string Id, string Name, string? AvatarUrl, string Role,
    int Unread, string? LastText, DateTimeOffset? LastTime);
public record SendChatDto([Required, MinLength(1), MaxLength(1000)] string Text);