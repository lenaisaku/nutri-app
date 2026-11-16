using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;
using Nutri.Api.Configuration;

namespace Nutri.Api.Services;

public class EmailService : IEmailService
{
    private readonly EmailSettings _s;
    public EmailService(IOptions<EmailSettings> opt) => _s = opt.Value;

    public async Task SendAsync(string to, string subject, string htmlBody)
    {
        var msg = new MimeMessage();
        msg.From.Add(MailboxAddress.Parse(_s.From));
        msg.To.Add(MailboxAddress.Parse(to));
        msg.Subject = subject;
        msg.Body = new BodyBuilder { HtmlBody = htmlBody }.ToMessageBody();

        using var client = new SmtpClient();
        await client.ConnectAsync(_s.Host, _s.Port, SecureSocketOptions.StartTlsWhenAvailable);
        if (!string.IsNullOrEmpty(_s.User))
            await client.AuthenticateAsync(_s.User, _s.Password);
        await client.SendAsync(FormatOptions.Default, msg);
        await client.DisconnectAsync(true);
    }
}