using DuoPrime.Api.Auth;
using DuoPrime.Api.Contracts;
using DuoPrime.Api.Data;
using DuoPrime.Api.Domain;
using DuoPrime.Api.Services;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace DuoPrime.Api.Endpoints;

public static class AdminEndpoints
{
    /// <summary>Request size allowed for a video upload: the 500 MB video limit plus room for the form.</summary>
    private const long VideoRequestLimit = 520L * 1024 * 1024;

    public static void MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var admin = app.MapGroup("/api/admin").WithTags("Admin").RequireAuthorization(TokenService.AdminRole);

        admin.MapGet("/dashboard", async (AppDbContext db, CancellationToken ct) =>
        {
            var weekAgo = DateTime.UtcNow.AddDays(-7);
            var latest = await db.Inquiries.AsNoTracking().Include(i => i.Property)
                .OrderByDescending(i => i.CreatedAt).Take(6).ToListAsync(ct);
            return new DashboardDto(
                await db.Properties.CountAsync(p => p.Status == ListingStatus.Active, ct),
                await db.Properties.CountAsync(p => p.Status == ListingStatus.Draft, ct),
                await db.Properties.CountAsync(p => p.Status == ListingStatus.Sold || p.Status == ListingStatus.Rented, ct),
                await db.Inquiries.CountAsync(i => !i.IsHandled, ct),
                await db.Inquiries.CountAsync(i => i.CreatedAt >= weekAgo, ct),
                latest.Select(i => i.ToDto()).ToList());
        });

        // ---- Properties ----
        admin.MapGet("/properties", async ([AsParameters] PropertyQuery f, ListingStatus? status, AppDbContext db, CancellationToken ct) =>
        {
            var page = f.PageOr1;
            var size = f.SizeOr(20, 100);
            var q = PublicEndpoints.ApplyFilters(db.Properties.AsNoTracking(), f);
            if (status is { } s) q = q.Where(p => p.Status == s);
            var total = await q.CountAsync(ct);
            var rows = await q.OrderByDescending(p => p.UpdatedAt)
                .Skip((page - 1) * size).Take(size)
                .Select(p => new AdminPropertyRowDto(
                    p.Id, p.Slug, p.Title, p.ListingType, p.PropertyType, p.Status, p.Price, p.AreaM2, p.City, p.Neighborhood,
                    p.IsVerified, p.IsFeatured,
                    p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(),
                    p.Images.Count, p.Inquiries.Count(i => !i.IsHandled), p.UpdatedAt))
                .ToListAsync(ct);
            return new PagedResult<AdminPropertyRowDto>(rows, total, page, size);
        });

        admin.MapGet("/properties/{id:int}", async Task<Results<Ok<PropertyDetailDto>, NotFound>> (
            int id, AppDbContext db, MarketStats market, CancellationToken ct) =>
        {
            var p = await db.Properties.AsNoTracking().Include(x => x.Images).FirstOrDefaultAsync(x => x.Id == id, ct);
            return p is null ? TypedResults.NotFound() : TypedResults.Ok(p.ToDetail(await market.GetAsync(ct)));
        });

        admin.MapPost("/properties", async Task<Results<Created<PropertyDetailDto>, ValidationProblem>> (
            PropertyUpsertRequest r, AppDbContext db, MarketStats market, IMemoryCache cache, CancellationToken ct) =>
        {
            var errors = Validation.Validate(r);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            var p = new Property { Slug = "", Title = r.Title, City = r.City };
            p.Apply(r);
            p.Slug = await UniqueSlugAsync(db, $"{r.Title} {r.City}", null, ct);
            db.Properties.Add(p);
            await db.SaveChangesAsync(ct);
            MarketStats.Invalidate(cache);
            return TypedResults.Created($"/api/admin/properties/{p.Id}", p.ToDetail(await market.GetAsync(ct)));
        });

        admin.MapPut("/properties/{id:int}", async Task<Results<Ok<PropertyDetailDto>, ValidationProblem, NotFound>> (
            int id, PropertyUpsertRequest r, AppDbContext db, MarketStats market, IMemoryCache cache, CancellationToken ct) =>
        {
            var errors = Validation.Validate(r);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            var p = await db.Properties.Include(x => x.Images).FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return TypedResults.NotFound();
            p.Apply(r);
            await db.SaveChangesAsync(ct);
            MarketStats.Invalidate(cache);
            return TypedResults.Ok(p.ToDetail(await market.GetAsync(ct)));
        });

        admin.MapDelete("/properties/{id:int}", async Task<Results<NoContent, NotFound>> (
            int id, AppDbContext db, ImageStorage storage, IMemoryCache cache, CancellationToken ct) =>
        {
            var p = await db.Properties.FindAsync([id], ct);
            if (p is null) return TypedResults.NotFound();
            db.Properties.Remove(p);
            await db.SaveChangesAsync(ct);
            storage.DeleteFolder(id);
            MarketStats.Invalidate(cache);
            return TypedResults.NoContent();
        });

        // ---- Photos ----
        admin.MapPost("/properties/{id:int}/images", async Task<Results<Ok<List<ImageDto>>, NotFound, ValidationProblem>> (
            int id, [FromForm] IFormFileCollection files, AppDbContext db, ImageStorage storage, CancellationToken ct) =>
        {
            var p = await db.Properties.Include(x => x.Images).FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return TypedResults.NotFound();
            if (files.Count == 0)
                return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["files"] = ["Zgjidh të paktën një foto."] });
            if (p.Images.Count + files.Count > 60)
                return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["files"] = ["Një pronë mund të ketë deri në 60 foto."] });

            var next = p.Images.Count == 0 ? 0 : p.Images.Max(i => i.SortOrder) + 1;
            var saved = new List<string>();
            try
            {
                foreach (var f in files)
                {
                    var (url, name) = await storage.SaveAsync(f, id, ct);
                    saved.Add(url);
                    p.Images.Add(new PropertyImage { Url = url, FileName = name, SortOrder = next++ });
                }
            }
            catch (InvalidDataException ex)
            {
                foreach (var url in saved) storage.Delete(url);
                return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["files"] = [ex.Message] });
            }
            p.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            return TypedResults.Ok(p.Images.OrderBy(i => i.SortOrder).Select(i => new ImageDto(i.Id, i.Url, i.SortOrder)).ToList());
        }).DisableAntiforgery(); // JWT in the Authorization header, not cookies, so CSRF does not apply.

        // ---- Video (one uploaded video per listing) ----
        admin.MapPost("/properties/{id:int}/video", async Task<Results<Ok<VideoDto>, NotFound, ValidationProblem>> (
            int id, IFormFile file, AppDbContext db, ImageStorage storage, CancellationToken ct) =>
        {
            var p = await db.Properties.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return TypedResults.NotFound();
            string url;
            try { url = await storage.SaveVideoAsync(file, id, ct); }
            catch (InvalidDataException ex)
            {
                return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["file"] = [ex.Message] });
            }
            if (p.VideoFileUrl is { } old) storage.Delete(old);
            p.VideoFileUrl = url;
            p.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            return TypedResults.Ok(new VideoDto(url));
        })
        .DisableAntiforgery()
        .WithMetadata(new RequestSizeLimitAttribute(VideoRequestLimit))
        .WithFormOptions(multipartBodyLengthLimit: VideoRequestLimit);

        admin.MapDelete("/properties/{id:int}/video", async Task<Results<NoContent, NotFound>> (
            int id, AppDbContext db, ImageStorage storage, CancellationToken ct) =>
        {
            var p = await db.Properties.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (p is null) return TypedResults.NotFound();
            if (p.VideoFileUrl is { } old) storage.Delete(old);
            p.VideoFileUrl = null;
            p.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            return TypedResults.NoContent();
        });

        admin.MapPut("/properties/{id:int}/images/order", async Task<Results<NoContent, NotFound>> (
            int id, ReorderImagesRequest r, AppDbContext db, CancellationToken ct) =>
        {
            var images = await db.PropertyImages.Where(i => i.PropertyId == id).ToListAsync(ct);
            if (images.Count == 0) return TypedResults.NotFound();
            for (var i = 0; i < r.ImageIds.Count; i++)
                if (images.FirstOrDefault(x => x.Id == r.ImageIds[i]) is { } img) img.SortOrder = i;
            await db.SaveChangesAsync(ct);
            return TypedResults.NoContent();
        });

        admin.MapDelete("/properties/{id:int}/images/{imageId:int}", async Task<Results<NoContent, NotFound>> (
            int id, int imageId, AppDbContext db, ImageStorage storage, CancellationToken ct) =>
        {
            var img = await db.PropertyImages.FirstOrDefaultAsync(i => i.Id == imageId && i.PropertyId == id, ct);
            if (img is null) return TypedResults.NotFound();
            db.PropertyImages.Remove(img);
            await db.SaveChangesAsync(ct);
            storage.Delete(img.Url);
            return TypedResults.NoContent();
        });

        // ---- Inquiries ----
        admin.MapGet("/inquiries", async (bool? handled, int? page, AppDbContext db, CancellationToken ct) =>
        {
            var pageNo = Math.Max(1, page ?? 1);
            const int size = 25;
            var q = db.Inquiries.AsNoTracking().Include(i => i.Property).AsQueryable();
            if (handled is { } h) q = q.Where(i => i.IsHandled == h);
            var total = await q.CountAsync(ct);
            var items = await q.OrderBy(i => i.IsHandled).ThenByDescending(i => i.CreatedAt)
                .Skip((pageNo - 1) * size).Take(size).ToListAsync(ct);
            return new PagedResult<InquiryDto>(items.Select(i => i.ToDto()).ToList(), total, pageNo, size);
        });

        admin.MapPatch("/inquiries/{id:int}", async Task<Results<NoContent, NotFound>> (
            int id, [FromBody] bool isHandled, AppDbContext db, CancellationToken ct) =>
        {
            var i = await db.Inquiries.FindAsync([id], ct);
            if (i is null) return TypedResults.NotFound();
            i.IsHandled = isHandled;
            await db.SaveChangesAsync(ct);
            return TypedResults.NoContent();
        });

        admin.MapDelete("/inquiries/{id:int}", async Task<Results<NoContent, NotFound>> (int id, AppDbContext db, CancellationToken ct) =>
        {
            var i = await db.Inquiries.FindAsync([id], ct);
            if (i is null) return TypedResults.NotFound();
            db.Inquiries.Remove(i);
            await db.SaveChangesAsync(ct);
            return TypedResults.NoContent();
        });
    }

    private static async Task<string> UniqueSlugAsync(AppDbContext db, string text, int? exceptId, CancellationToken ct)
    {
        var baseSlug = Slug.From(text);
        var slug = baseSlug;
        for (var n = 2; await db.Properties.AnyAsync(p => p.Slug == slug && p.Id != exceptId, ct); n++)
            slug = $"{baseSlug}-{n}";
        return slug;
    }
}
