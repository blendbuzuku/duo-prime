using System.Globalization;
using DuoPrime.Api.Contracts;
using DuoPrime.Api.Data;
using DuoPrime.Api.Domain;
using DuoPrime.Api.Services;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DuoPrime.Api.Endpoints;

public class CompanyOptions
{
    public string Name { get; set; } = "DUO PRIME SH.P.K.";
    public string Phone { get; set; } = "";
    /// <summary>WhatsApp number in international format without "+" or spaces, e.g. 38344123456.</summary>
    public string WhatsApp { get; set; } = "";
    public string Email { get; set; } = "";
    public string Address { get; set; } = "";
    /// <summary>Business registration number (Numri i biznesit), shown in the footer.</summary>
    public string BusinessNumber { get; set; } = "";
    /// <summary>Owner shown in "Meet the owner", the About page and on every listing. Leave empty to show only the role.</summary>
    public string OwnerName { get; set; } = "";
    public string OwnerPhoto { get; set; } = "/team/owner.jpg";
    public string OwnerAvatar { get; set; } = "/team/owner-face.jpg";
}

public static class PublicEndpoints
{
    private static readonly ListingStatus[] Visible = [ListingStatus.Active, ListingStatus.Reserved];

    public static void MapPublicEndpoints(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api").WithTags("Public");

        api.MapGet("/properties", SearchAsync);
        api.MapGet("/properties/{slug}", GetBySlugAsync);
        api.MapGet("/meta/cities", CitiesAsync);
        api.MapGet("/meta/stats", StatsAsync);
        api.MapGet("/meta/types", TypesAsync);
        api.MapGet("/meta/contact", (IOptions<CompanyOptions> o) =>
            new ContactInfoDto(o.Value.Name, o.Value.Phone, o.Value.WhatsApp, o.Value.Email, o.Value.Address,
            o.Value.OwnerName, o.Value.OwnerPhoto, o.Value.OwnerAvatar, o.Value.BusinessNumber));
        api.MapPost("/inquiries", CreateInquiryAsync).RequireRateLimiting("inquiries");
    }

    internal static IQueryable<Property> ApplyFilters(IQueryable<Property> q, PropertyQuery f)
    {
        if (f.ListingType is { } lt) q = q.Where(p => p.ListingType == lt);
        if (f.PropertyType is { } pt) q = q.Where(p => p.PropertyType == pt);
        if (!string.IsNullOrWhiteSpace(f.City))
        {
            var city = f.City.Trim().ToLower();
            q = q.Where(p => p.City.ToLower() == city);
        }
        if (!string.IsNullOrWhiteSpace(f.Neighborhood))
        {
            var n = f.Neighborhood.Trim().ToLower();
            q = q.Where(p => p.Neighborhood != null && p.Neighborhood.ToLower() == n);
        }
        if (!string.IsNullOrWhiteSpace(f.Q))
        {
            var term = $"%{f.Q.Trim()}%";
            q = q.Where(p => EF.Functions.ILike(p.Title, term) || EF.Functions.ILike(p.City, term) ||
                             (p.Neighborhood != null && EF.Functions.ILike(p.Neighborhood, term)) ||
                             (p.Address != null && EF.Functions.ILike(p.Address, term)));
        }
        if (f.MinPrice is { } min) q = q.Where(p => p.Price >= min);
        if (f.MaxPrice is { } max) q = q.Where(p => p.Price <= max);
        if (f.MinBedrooms is { } beds) q = q.Where(p => p.Bedrooms >= beds);
        if (f.MinArea is { } area) q = q.Where(p => p.AreaM2 >= area);
        if (f.VerifiedOnly == true) q = q.Where(p => p.IsVerified);
        if (f.Featured == true) q = q.Where(p => p.IsFeatured);
        if (f.PriceDropped == true) q = q.Where(p => p.PreviousPrice != null && p.PreviousPrice > p.Price);
        if (TryParseBounds(f.Bounds, out var s, out var w, out var n2, out var e))
            q = q.Where(p => p.Latitude != null && p.Longitude != null &&
                             p.Latitude >= s && p.Latitude <= n2 && p.Longitude >= w && p.Longitude <= e);
        if (!string.IsNullOrWhiteSpace(f.Ids))
        {
            var ids = f.Ids.Split(',').Select(x => int.TryParse(x, out var i) ? i : 0).Where(i => i > 0).Take(100).ToList();
            q = q.Where(p => ids.Contains(p.Id));
        }
        return q;
    }

    private static async Task<PagedResult<PropertyCardDto>> SearchAsync(
        [AsParameters] PropertyQuery f, AppDbContext db, MarketStats market, CancellationToken ct)
    {
        var page = f.PageOr1;
        var size = f.SizeOr(12, 200);

        var q = ApplyFilters(db.Properties.AsNoTracking().Where(p => Visible.Contains(p.Status)), f);

        q = f.Sort switch
        {
            "price_asc" => q.OrderBy(p => p.Price),
            "price_desc" => q.OrderByDescending(p => p.Price),
            "ppm_asc" => q.OrderBy(p => p.Price / p.AreaM2),
            "area_desc" => q.OrderByDescending(p => p.AreaM2),
            "newest" => q.OrderByDescending(p => p.CreatedAt),
            _ => q.OrderByDescending(p => p.IsFeatured).ThenByDescending(p => p.IsVerified).ThenByDescending(p => p.CreatedAt),
        };

        var total = await q.CountAsync(ct);
        var items = await q.Skip((page - 1) * size).Take(size)
            .Include(p => p.Images).AsSplitQuery().ToListAsync(ct);
        var stats = await market.GetAsync(ct);
        return new PagedResult<PropertyCardDto>(items.Select(p => p.ToCard(stats)).ToList(), total, page, size);
    }

    private static async Task<Results<Ok<PropertyDetailDto>, NotFound>> GetBySlugAsync(
        string slug, AppDbContext db, MarketStats market, CancellationToken ct)
    {
        var p = await db.Properties.AsNoTracking().Include(x => x.Images)
            .FirstOrDefaultAsync(x => x.Slug == slug && x.Status != ListingStatus.Draft, ct);
        if (p is null) return TypedResults.NotFound();
        return TypedResults.Ok(p.ToDetail(await market.GetAsync(ct)));
    }

    private static async Task<List<CityStatDto>> CitiesAsync(AppDbContext db, ListingType? listingType, CancellationToken ct)
    {
        var q = db.Properties.AsNoTracking().Where(p => p.Status == ListingStatus.Active && p.AreaM2 > 0);
        if (listingType is { } lt) q = q.Where(p => p.ListingType == lt);
        var rows = await q.GroupBy(p => p.City)
            .Select(g => new
            {
                City = g.Key, Count = g.Count(), Avg = g.Average(p => p.Price / p.AreaM2),
                // €/m² shown per city is for apartments when there are any, so land doesn't pull it down.
                AptAvg = g.Where(p => p.PropertyType == PropertyType.Apartment).Average(p => (decimal?)(p.Price / p.AreaM2)),
            })
            .OrderByDescending(x => x.Count).ToListAsync(ct);
        return rows.Select(r => new CityStatDto(r.City, r.Count, Math.Round(r.AptAvg ?? r.Avg, 0))).ToList();
    }

    private static async Task<SiteStatsDto> StatsAsync(AppDbContext db, CancellationToken ct)
    {
        var active = db.Properties.AsNoTracking().Where(p => p.Status == ListingStatus.Active);
        var count = await active.CountAsync(ct);
        if (count == 0) return new SiteStatsDto(0, 0, null, null, 0);
        var verified = await active.CountAsync(p => p.IsVerified, ct);
        var weekAgo = DateTime.UtcNow.AddDays(-7);
        var newThisWeek = await active.CountAsync(p => p.CreatedAt >= weekAgo, ct);
        // Average €/m² is for apartments only: land and garages would distort it.
        var top = await active.Where(p => p.ListingType == ListingType.Sale && p.PropertyType == PropertyType.Apartment && p.AreaM2 > 0)
            .GroupBy(p => p.City)
            .Select(g => new { City = g.Key, Count = g.Count(), Avg = g.Average(p => p.Price / p.AreaM2) })
            .OrderByDescending(x => x.Count).FirstOrDefaultAsync(ct);
        return new SiteStatsDto(count, (int)Math.Round(verified * 100.0 / count), top is null ? null : Math.Round(top.Avg, 0), top?.City, newThisWeek);
    }

    private static async Task<List<TypeCountDto>> TypesAsync(AppDbContext db, ListingType? listingType, CancellationToken ct)
    {
        var q = db.Properties.AsNoTracking().Where(p => p.Status == ListingStatus.Active);
        if (listingType is { } lt) q = q.Where(p => p.ListingType == lt);
        var rows = await q.GroupBy(p => p.PropertyType)
            .Select(g => new { Type = g.Key, Count = g.Count(), From = g.Min(p => p.Price) }).ToListAsync(ct);
        return rows.Select(r => new TypeCountDto(r.Type, r.Count, r.From)).ToList();
    }

    private static async Task<Results<Created, ValidationProblem, NotFound>> CreateInquiryAsync(
        InquiryRequest r, AppDbContext db, InquiryMailer mailer, ILoggerFactory lf, CancellationToken ct)
    {
        // Bots fill the hidden "website" field. Pretend it worked and drop it.
        if (!string.IsNullOrEmpty(r.Website)) return TypedResults.Created();

        var errors = Validation.Validate(r);
        if (errors.Count > 0) return TypedResults.ValidationProblem(errors);

        if (r.PropertyId is { } pid && !await db.Properties.AnyAsync(p => p.Id == pid && p.Status != ListingStatus.Draft, ct))
            return TypedResults.NotFound();

        var inquiry = new Inquiry
        {
            PropertyId = r.PropertyId,
            Type = r.Type,
            Name = r.Name.Trim(),
            Phone = r.Phone.Trim(),
            Email = string.IsNullOrWhiteSpace(r.Email) ? null : r.Email.Trim(),
            Message = string.IsNullOrWhiteSpace(r.Message) ? null : r.Message.Trim(),
            PreferredDate = r.PreferredDate?.ToUniversalTime(),
        };
        db.Inquiries.Add(inquiry);
        await db.SaveChangesAsync(ct);
        var prop = r.PropertyId is { } id
            ? await db.Properties.AsNoTracking().Where(p => p.Id == id).Select(p => new { p.Title, p.Slug }).FirstOrDefaultAsync(ct)
            : null;
        mailer.Enqueue(new InquiryMail(inquiry, prop?.Title, prop?.Slug, r.Lang == "en" ? "en" : "sq"));
        lf.CreateLogger("Inquiries").LogInformation("New {Type} inquiry for property {PropertyId}", r.Type, r.PropertyId);
        return TypedResults.Created();
    }

    private static bool TryParseBounds(string? s, out double south, out double west, out double north, out double east)
    {
        south = west = north = east = 0;
        if (string.IsNullOrWhiteSpace(s)) return false;
        var parts = s.Split(',');
        if (parts.Length != 4) return false;
        var ok = double.TryParse(parts[0], NumberStyles.Float, CultureInfo.InvariantCulture, out south)
               & double.TryParse(parts[1], NumberStyles.Float, CultureInfo.InvariantCulture, out west)
               & double.TryParse(parts[2], NumberStyles.Float, CultureInfo.InvariantCulture, out north)
               & double.TryParse(parts[3], NumberStyles.Float, CultureInfo.InvariantCulture, out east);
        return ok && south <= north && west <= east;
    }
}

public static class Validation
{
    public static Dictionary<string, string[]> Validate(object model)
    {
        var ctx = new System.ComponentModel.DataAnnotations.ValidationContext(model);
        var results = new List<System.ComponentModel.DataAnnotations.ValidationResult>();
        System.ComponentModel.DataAnnotations.Validator.TryValidateObject(model, ctx, results, true);
        return results
            .SelectMany(r => (r.MemberNames.Any() ? r.MemberNames : [""]).Select(m => (m, r.ErrorMessage ?? "Invalid")))
            .GroupBy(x => x.m)
            .ToDictionary(g => JsonNamingPolicyCamel(g.Key), g => g.Select(x => x.Item2).ToArray());
    }

    private static string JsonNamingPolicyCamel(string s) =>
        string.IsNullOrEmpty(s) ? s : char.ToLowerInvariant(s[0]) + s[1..];
}
