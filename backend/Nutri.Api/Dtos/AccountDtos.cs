using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record ForgotPasswordDto([Required, EmailAddress] string Email);
public record ResetPasswordDto([Required] string Token, [Required, MinLength(6)] string NewPassword);
public record ChangePasswordDto([Required] string CurrentPassword, [Required, MinLength(6)] string NewPassword);
public record ChangeEmailDto([Required, EmailAddress] string NewEmail, [Required] string Password);
public record ConfirmEmailDto([Required] string Token);