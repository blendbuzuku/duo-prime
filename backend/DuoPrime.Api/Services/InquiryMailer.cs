using System.Net;
using System.Net.Mail;
using System.Text;
using System.Threading.Channels;
using DuoPrime.Api.Domain;
using DuoPrime.Api.Endpoints;
using Microsoft.Extensions.Options;

namespace DuoPrime.Api.Services;

public class EmailOptions
{
    /// <summary>SMTP server. For Gmail: smtp.gmail.com, port 587.</summary>
    public string Host { get; set; } = "smtp.gmail.com";
    public int Port { get; set; } = 587;
    public bool UseSsl { get; set; } = true;
    /// <summary>The mailbox that sends the e-mails, e.g. duoprime.shpk@gmail.com.</summary>
    public string User { get; set; } = "";
    /// <summary>For Gmail this is an "App password" (Google account → Security → App passwords), not the normal password.</summary>
    public string Password { get; set; } = "";
    /// <summary>Where new enquiries are sent. Empty = the company e-mail (Company:Email).</summary>
    public string NotifyTo { get; set; } = "";
    /// <summary>Public address of the site, used for links in the e-mail, e.g. https://duoprime.com.</summary>
    public string SiteUrl { get; set; } = "";
}

public record InquiryMail(Inquiry Inquiry, string? PropertyTitle, string? PropertySlug);

/// <summary>Sends an e-mail to the company for every new enquiry, in the background so the visitor never waits.</summary>
public class InquiryMailer(IOptions<EmailOptions> email, IOptions<CompanyOptions> company, ILogger<InquiryMailer> log) : BackgroundService
{
    private readonly Channel<InquiryMail> _queue = Channel.CreateBounded<InquiryMail>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });
    private static readonly TimeZoneInfo Kosovo = FindZone();

    public bool Enabled => !string.IsNullOrWhiteSpace(email.Value.User) && !string.IsNullOrWhiteSpace(email.Value.Password);

    public void Enqueue(InquiryMail mail)
    {
        if (!Enabled) return;
        _queue.Writer.TryWrite(mail);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!Enabled) log.LogInformation("E-mail notifications are off. Set Email:User and Email:Password to turn them on.");
        await foreach (var mail in _queue.Reader.ReadAllAsync(stoppingToken))
        {
            try { await SendAsync(mail, stoppingToken); }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                log.LogError(ex, "Could not send the e-mail for enquiry {Id}", mail.Inquiry.Id);
            }
        }
    }

    private async Task SendAsync(InquiryMail m, CancellationToken ct)
    {
        var o = email.Value;
        var to = string.IsNullOrWhiteSpace(o.NotifyTo) ? company.Value.Email : o.NotifyTo;
        if (string.IsNullOrWhiteSpace(to)) return;
        var i = m.Inquiry;
        var kind = i.Type == InquiryType.Viewing ? "Shikim i ri" : "Pyetje e re";
        var subject = m.PropertyTitle is null ? $"{kind} nga {i.Name}" : $"{kind}: {m.PropertyTitle} (DP-{i.PropertyId:0000})";

        var site = o.SiteUrl.TrimEnd('/');
        var b = new StringBuilder();
        b.AppendLine($"{kind} nga faqja DUO PRIME").AppendLine();
        b.AppendLine($"Emri:     {i.Name}");
        b.AppendLine($"Telefoni: {i.Phone}");
        if (i.Email is not null) b.AppendLine($"Email:    {i.Email}");
        if (i.PreferredDate is { } d) b.AppendLine($"Termini:         {TimeZoneInfo.ConvertTimeFromUtc(d, Kosovo):dd.MM.yyyy HH:mm}");
        if (m.PropertyTitle is not null)
        {
            b.AppendLine($"Prona:    {m.PropertyTitle} (DP-{i.PropertyId:0000})");
            if (site.Length > 0 && m.PropertySlug is not null) b.AppendLine($"Linku:    {site}/prona/{m.PropertySlug}");
        }
        if (i.Message is not null) b.AppendLine().AppendLine("Mesazhi:").AppendLine(i.Message);
        b.AppendLine();
        var wa = new string(i.Phone.Where(char.IsDigit).ToArray());
        if (wa.Length > 0) b.AppendLine($"WhatsApp: https://wa.me/{(wa.StartsWith("0") ? "383" + wa[1..] : wa)}");
        if (site.Length > 0) b.AppendLine($"Të gjitha kërkesat: {site}/admin/kerkesat");

        using var msg = new MailMessage(new MailAddress(o.User, "DUO PRIME"), new MailAddress(to))
        {
            Subject = subject,
            Body = b.ToString(),
            BodyEncoding = Encoding.UTF8,
            SubjectEncoding = Encoding.UTF8,
        };
        if (i.Email is not null && MailAddress.TryCreate(i.Email, out var reply)) msg.ReplyToList.Add(reply);

        using var smtp = new SmtpClient(o.Host, o.Port) { EnableSsl = o.UseSsl, Credentials = new NetworkCredential(o.User, o.Password) };
        await smtp.SendMailAsync(msg, ct);
        log.LogInformation("Sent e-mail for enquiry {Id} to {To}", i.Id, to);
    }

    private static TimeZoneInfo FindZone()
    {
        foreach (var id in new[] { "Europe/Belgrade", "Central Europe Standard Time" })
            if (TimeZoneInfo.TryFindSystemTimeZoneById(id, out var tz)) return tz;
        return TimeZoneInfo.Utc;
    }
}
