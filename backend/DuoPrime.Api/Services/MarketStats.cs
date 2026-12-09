using DuoPrime.Api.Data;
using DuoPrime.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace DuoPrime.Api.Services;

/// <summary>
/// Average price per m² by city and neighbourhood, used for the "fair price" check.
/// Needs at least <see cref="MinComparables"/> similar active listings, otherwise no verdict is shown.
/// </summary>
public class MarketStats(AppDbContext db, IMemoryCache cache)
{
    public const int MinComparables = 3;
    private const string CacheKey = "market-stats";

    public record Avg(decimal PricePerM2, int Count);

    public record Snapshot(
        Dictionary<(ListingType, PropertyType, string, string), Avg> ByNeighborhood,
        Dictionary<(ListingType, PropertyType, string), Avg> ByCity);

    public static void Invalidate(IMemoryCache cache) => cache.Remove(CacheKey);

    public async Task<Snapshot> GetAsync(CancellationToken ct = default)
    {
        if (cache.TryGetValue(CacheKey, out Snapshot? snap) && snap is not null) return snap;

        var rows = await db.Properties.AsNoTracking()
            .Where(p => p.Status == ListingStatus.Active && p.AreaM2 > 0 && p.Price > 0)
            .Select(p => new { p.ListingType, p.PropertyType, p.City, p.Neighborhood, Ppm = p.Price / p.AreaM2 })
            .ToListAsync(ct);

        var byN = rows.Where(r => !string.IsNullOrWhiteSpace(r.Neighborhood))
            .GroupBy(r => (r.ListingType, r.PropertyType, Norm(r.City), Norm(r.Neighborhood!)))
            .ToDictionary(g => g.Key, g => new Avg(Math.Round(g.Average(x => x.Ppm), 0), g.Count()));
        var byC = rows.GroupBy(r => (r.ListingType, r.PropertyType, Norm(r.City)))
            .ToDictionary(g => g.Key, g => new Avg(Math.Round(g.Average(x => x.Ppm), 0), g.Count()));

        snap = new Snapshot(byN, byC);
        cache.Set(CacheKey, snap, TimeSpan.FromMinutes(10));
        return snap;
    }

    public static (decimal? Avg, int? Percent, int Count) Compare(Snapshot s, Property p)
    {
        if (p.AreaM2 <= 0) return (null, null, 0);
        Avg? avg = null;
        if (!string.IsNullOrWhiteSpace(p.Neighborhood) &&
            s.ByNeighborhood.TryGetValue((p.ListingType, p.PropertyType, Norm(p.City), Norm(p.Neighborhood)), out var n) &&
            n.Count >= MinComparables)
            avg = n;
        else if (s.ByCity.TryGetValue((p.ListingType, p.PropertyType, Norm(p.City)), out var c) && c.Count >= MinComparables)
            avg = c;

        if (avg is null || avg.PricePerM2 <= 0) return (null, null, avg?.Count ?? 0);
        var ppm = p.Price / p.AreaM2;
        var pct = (int)Math.Round((ppm - avg.PricePerM2) / avg.PricePerM2 * 100m);
        return (avg.PricePerM2, pct, avg.Count);
    }

    private static string Norm(string s) => s.Trim().ToLowerInvariant();
}
