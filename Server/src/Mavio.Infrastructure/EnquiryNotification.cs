using System.Net;
using System.Net.Mail;
using Mavio.Application;
using Mavio.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mavio.Infrastructure;

public sealed class SmtpSettings
{
    public string? Host { get; set; }
    public int Port { get; set; } = 587;
    public string? From { get; set; }
    public string? Administrator { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }
}

public sealed class EnquiryNotification(IOptions<SmtpSettings> options, ILogger<EnquiryNotification> logger,
    MavioDbContext db, TimeProvider clock)
    : IEnquiryNotification
{
    public async Task SendAsync(Enquiry enquiry, CancellationToken cancellationToken)
    {
        var settings = options.Value;
        if (string.IsNullOrWhiteSpace(settings.Host) || string.IsNullOrWhiteSpace(settings.From))
            return;
        using var client = new SmtpClient(settings.Host, settings.Port) { EnableSsl = true };
        if (!string.IsNullOrWhiteSpace(settings.Username))
            client.Credentials = new NetworkCredential(settings.Username, settings.Password);

        await SendMessageAsync(client, settings.From, enquiry.Email, enquiry, "customer", cancellationToken);
        if (!string.IsNullOrWhiteSpace(settings.Administrator))
            await SendMessageAsync(client, settings.From, settings.Administrator, enquiry,
                "administrator", cancellationToken);
    }

    private async Task SendMessageAsync(SmtpClient client, string from, string to, Enquiry enquiry,
        string recipientKind, CancellationToken cancellationToken)
    {
        var delivered = false;
        try
        {
            using var message = new MailMessage(from, to, $"MAVIO enquiry {enquiry.Reference}",
                $"MAVIO Infotech received enquiry {enquiry.Reference}.");
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(TimeSpan.FromSeconds(10));
            await client.SendMailAsync(message, timeout.Token);
            delivered = true;
        }
        catch (Exception exception) when (exception is SmtpException or FormatException or InvalidOperationException ||
            exception is OperationCanceledException && !cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning("Enquiry notification failed for {Reference} ({RecipientKind}, {FailureKind}).",
                enquiry.Reference, recipientKind, exception.GetType().Name);
        }
        var attempt = new EmailNotificationLog(Guid.NewGuid(), enquiry.Id, recipientKind, delivered, clock.GetUtcNow());
        db.Add(attempt);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            db.Entry(attempt).State = EntityState.Detached;
            logger.LogWarning("Could not record the email attempt for enquiry {Reference}.", enquiry.Reference);
        }
    }
}
