using DuoPrime.Api.Contracts;
using DuoPrime.Api.Domain;
using DuoPrime.Api.Services;

namespace DuoPrime.Api.Endpoints;

public static class Mapping
{
    public static decimal PricePerM2(this Property p) => p.AreaM2 > 0 ? Math.Round(p.Price / p.AreaM2, 0) : 0;

    public static PropertyCardDto ToCard(this Property p, MarketStats.Snapshot stats)
    {
        var (avg, pct, _) = MarketStats.Compare(stats, p);
        var images = p.Images.OrderBy(i => i.SortOrder).ToList();
        return new PropertyCardDto(
            p.Id, p.Slug, p.Title, p.TitleEn, p.ListingType, p.PropertyType, p.Status,
            p.Price, p.PreviousPrice, p.AreaM2, p.PricePerM2(),
            p.Bedrooms, p.Bathrooms, p.Floor, p.City, p.Neighborhood, p.Latitude, p.Longitude,
            p.IsVerified, p.OwnershipChecked, p.IsFeatured,
            images.FirstOrDefault()?.Url, images.Count, !string.IsNullOrEmpty(p.VideoUrl) || !string.IsNullOrEmpty(p.VideoFileUrl),
            p.CreatedAt, avg, pct);
    }

    public static PropertyDetailDto ToDetail(this Property p, MarketStats.Snapshot stats)
    {
        var (avg, pct, count) = MarketStats.Compare(stats, p);
        return new PropertyDetailDto(
            p.Id, p.Slug, p.Title, p.TitleEn, p.Description, p.DescriptionEn,
            p.ListingType, p.PropertyType, p.Status, p.Price, p.PreviousPrice, p.AreaM2, p.PricePerM2(),
            p.Bedrooms, p.Bathrooms, p.Floor, p.TotalFloors, p.YearBuilt, p.HasElevator, p.HasParking, p.IsFurnished,
            p.City, p.Neighborhood, p.Address, p.Latitude, p.Longitude,
            p.IsVerified, p.OwnershipChecked, p.IsFeatured, p.VerifiedAt,
            p.Features, p.VideoUrl, p.VideoFileUrl, p.VirtualTourUrl,
            p.Images.OrderBy(i => i.SortOrder).Select(i => new ImageDto(i.Id, i.Url, i.SortOrder)).ToList(),
            p.CreatedAt, p.UpdatedAt, avg, pct, count);
    }

    public static InquiryDto ToDto(this Inquiry i) => new(
        i.Id, i.Type, i.Name, i.Phone, i.Email, i.Message, i.PreferredDate, i.IsHandled, i.CreatedAt,
        i.PropertyId, i.Property?.Title, i.Property?.Slug);

    public static void Apply(this Property p, PropertyUpsertRequest r)
    {
        if (p.Id != 0 && r.Price < p.Price) p.PreviousPrice = p.Price;
        else if (p.Id != 0 && r.Price > p.Price) p.PreviousPrice = null;
        if (r.IsVerified && !p.IsVerified) p.VerifiedAt = DateTime.UtcNow;
        if (!r.IsVerified) p.VerifiedAt = null;

        p.Title = r.Title.Trim();
        p.TitleEn = Clean(r.TitleEn);
        p.Description = r.Description.Trim();
        p.DescriptionEn = Clean(r.DescriptionEn);
        p.ListingType = r.ListingType;
        p.PropertyType = r.PropertyType;
        p.Status = r.Status;
        p.Price = r.Price;
        p.AreaM2 = r.AreaM2;
        p.Bedrooms = r.Bedrooms;
        p.Bathrooms = r.Bathrooms;
        p.Floor = r.Floor;
        p.TotalFloors = r.TotalFloors;
        p.YearBuilt = r.YearBuilt;
        p.HasElevator = r.HasElevator;
        p.HasParking = r.HasParking;
        p.IsFurnished = r.IsFurnished;
        p.City = r.City.Trim();
        p.Neighborhood = Clean(r.Neighborhood);
        p.Address = Clean(r.Address);
        p.Latitude = r.Latitude;
        p.Longitude = r.Longitude;
        p.IsVerified = r.IsVerified;
        p.OwnershipChecked = r.OwnershipChecked;
        p.IsFeatured = r.IsFeatured;
        p.Features = r.Features.Select(f => f.Trim()).Where(f => f.Length > 0).Distinct().Take(40).ToList();
        p.VideoUrl = Clean(r.VideoUrl);
        p.VirtualTourUrl = Clean(r.VirtualTourUrl);
        p.UpdatedAt = DateTime.UtcNow;
    }

    private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
