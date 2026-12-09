using System.Collections.Concurrent;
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
    /// <summary>Send the visitor a copy of their message when they leave an e-mail address.</summary>
    public bool SendVisitorCopy { get; set; } = true;
    /// <summary>Public address of the site, used for links in the e-mail, e.g. https://duoprime.com.</summary>
    public string SiteUrl { get; set; } = "";
}

public record InquiryMail(Inquiry Inquiry, string? PropertyTitle, string? PropertySlug, string Lang = "sq");

/// <summary>
/// Sends an e-mail to the company for every new enquiry and, when the visitor gave an e-mail,
/// a copy of their message to them. Runs in the background so the visitor never waits.
/// </summary>
public class InquiryMailer(IOptions<EmailOptions> email, IOptions<CompanyOptions> company, ILogger<InquiryMailer> log) : BackgroundService
{
    private readonly Channel<InquiryMail> _queue = Channel.CreateBounded<InquiryMail>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });
    private static readonly TimeZoneInfo Kosovo = FindZone();
    // Stops the form being used to flood someone's inbox: at most 3 copies per address per day.
    private readonly ConcurrentDictionary<string, List<DateTime>> _copiesSent = new(StringComparer.OrdinalIgnoreCase);
    private const int MaxCopiesPerDay = 3;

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
            try { await SendVisitorCopyAsync(mail, stoppingToken); }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                log.LogError(ex, "Could not send the visitor copy for enquiry {Id}", mail.Inquiry.Id);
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

    private async Task SendVisitorCopyAsync(InquiryMail m, CancellationToken ct)
    {
        var o = email.Value;
        var i = m.Inquiry;
        if (!o.SendVisitorCopy || i.Email is null || !MailAddress.TryCreate(i.Email, out var visitor)) return;
        if (!AllowCopy(visitor.Address)) { log.LogWarning("Skipped visitor copy for enquiry {Id}: daily limit reached", i.Id); return; }

        var c = company.Value;
        var en = m.Lang == "en";
        var site = o.SiteUrl.TrimEnd('/');
        var when = TimeZoneInfo.ConvertTimeFromUtc(i.CreatedAt, Kosovo);
        var owner = string.IsNullOrWhiteSpace(c.OwnerName) ? "DUO PRIME" : c.OwnerName;
        var firstName = owner.Split(' ')[0];
        // Albanian definite form: Shkelqim → Shkelqimi.
        var ownerSq = owner == "DUO PRIME" ? owner : firstName + ("aeiouëy".Contains(char.ToLower(firstName[^1])) ? "" : "i");

        var b = new StringBuilder();
        if (en)
        {
            b.AppendLine($"Hello {i.Name},").AppendLine();
            b.AppendLine("Thank you for your message. We received it and here is a copy for you.").AppendLine();
            if (m.PropertyTitle is not null) b.AppendLine($"Property: {m.PropertyTitle} (DP-{i.PropertyId:0000})");
            if (site.Length > 0 && m.PropertySlug is not null) b.AppendLine($"Link:     {site}/prona/{m.PropertySlug}");
            b.AppendLine($"Sent:     {when:dd.MM.yyyy HH:mm}");
            b.AppendLine($"Phone:    {i.Phone}");
            b.AppendLine().AppendLine("Your message:").AppendLine(i.Message ?? "(contact request, no message)").AppendLine();
            b.AppendLine($"{owner} will reply to you personally on WhatsApp or by phone, usually within the same day.");
            b.AppendLine("You can also reply to this e-mail.");
        }
        else
        {
            b.AppendLine($"Përshëndetje {i.Name},").AppendLine();
            b.AppendLine("Faleminderit për mesazhin. E morëm dhe ja një kopje për ju.").AppendLine();
            if (m.PropertyTitle is not null) b.AppendLine($"Prona:    {m.PropertyTitle} (DP-{i.PropertyId:0000})");
            if (site.Length > 0 && m.PropertySlug is not null) b.AppendLine($"Linku:    {site}/prona/{m.PropertySlug}");
            b.AppendLine($"Dërguar:  {when:dd.MM.yyyy HH:mm}");
            b.AppendLine($"Telefoni: {i.Phone}");
            b.AppendLine().AppendLine("Mesazhi juaj:").AppendLine(i.Message ?? "(kërkesë për kontakt, pa mesazh)").AppendLine();
            b.AppendLine($"{ownerSq} do t'ju përgjigjet personalisht në WhatsApp ose me telefon, zakonisht brenda ditës.");
            b.AppendLine("Mund t'i përgjigjeni edhe këtij emaili.");
        }
        b.AppendLine().AppendLine(c.Name);
        if (!string.IsNullOrWhiteSpace(c.Phone)) b.AppendLine($"Tel / WhatsApp: {c.Phone}");
        if (!string.IsNullOrWhiteSpace(c.WhatsApp)) b.AppendLine($"https://wa.me/{c.WhatsApp}");
        if (site.Length > 0) b.AppendLine(site);

        var subject = en
            ? (m.PropertyTitle is null ? "We received your message – DUO PRIME" : $"We received your message: {m.PropertyTitle}")
            : (m.PropertyTitle is null ? "E morëm mesazhin tuaj – DUO PRIME" : $"E morëm mesazhin tuaj: {m.PropertyTitle}");

        using var msg = new MailMessage(new MailAddress(o.User, "DUO PRIME"), visitor)
        {
            Subject = subject,
            Body = b.ToString(),
            BodyEncoding = Encoding.UTF8,
            SubjectEncoding = Encoding.UTF8,
        };
        var companyMail = string.IsNullOrWhiteSpace(o.NotifyTo) ? c.Email : o.NotifyTo;
        if (MailAddress.TryCreate(companyMail, out var replyTo)) msg.ReplyToList.Add(replyTo);

        using var smtp = new SmtpClient(o.Host, o.Port) { EnableSsl = o.UseSsl, Credentials = new NetworkCredential(o.User, o.Password) };
        await smtp.SendMailAsync(msg, ct);
        log.LogInformation("Sent visitor copy for enquiry {Id}", i.Id);
    }

    private bool AllowCopy(string address)
    {
        var now = DateTime.UtcNow;
        var list = _copiesSent.GetOrAdd(address, _ => []);
        lock (list)
        {
            list.RemoveAll(t => now - t > TimeSpan.FromDays(1));
            if (list.Count >= MaxCopiesPerDay) return false;
            list.Add(now);
            return true;
        }
    }

    private static TimeZoneInfo FindZone()
    {
        foreach (var id in new[] { "Europe/Belgrade", "Central Europe Standard Time" })
            if (TimeZoneInfo.TryFindSystemTimeZoneById(id, out var tz)) return tz;
        return TimeZoneInfo.Utc;
    }
}
