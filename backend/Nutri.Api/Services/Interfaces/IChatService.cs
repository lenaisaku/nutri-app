using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IChatService
{
    Task<List<ChatPartnerDto>> GetPartnersAsync(string me, bool isNutritionist);
    Task<(List<ChatMessageDto>? Value, string? Error)> GetMessagesAsync(string me, string other);
    Task<(ChatMessageDto? Value, string? Error)> SendAsync(string from, string to, string text);
    Task MarkReadAsync(string me, string other);
    Task<int> TotalUnreadAsync(string me);
}