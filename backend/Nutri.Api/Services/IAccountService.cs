namespace Nutri.Api.Services;

public interface IAccountService
{
    Task ForgotPasswordAsync(string email);
    Task<string?> ResetPasswordAsync(string token, string newPassword);
    Task<string?> ChangePasswordAsync(string userId, string? currentToken, string currentPassword, string newPassword);
    Task<string?> RequestEmailChangeAsync(string userId, string newEmail, string password);
    Task<string?> ConfirmEmailChangeAsync(string token);
}