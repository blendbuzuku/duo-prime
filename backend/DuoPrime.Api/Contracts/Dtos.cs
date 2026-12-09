using System.ComponentModel.DataAnnotations;
using DuoPrime.Api.Domain;

namespace DuoPrime.Api.Contracts;

public record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

public record PropertyCardDto(
    int Id, string Slug, string Title, string? TitleEn,
    ListingType ListingType, PropertyType PropertyType, ListingStatus Status,
    decimal Price, decimal? PreviousPrice, decimal AreaM2, decimal PricePerM2,
    int Bedrooms, int Bathrooms, int? Floor,
    string City, string? Neighborhood,
    double? Latitude, double? Longitude,
    bool IsVerified, bool OwnershipChecked, bool IsFeatured,
    string? CoverImage, int ImageCount, bool HasVideo,
    DateTime CreatedAt,
    decimal? AreaAvgPricePerM2, int? PriceVsAreaPercent);

public record PropertyDetailDto(
    int Id, string Slug, string Title, string? TitleEn, string Description, string? DescriptionEn,
    ListingType ListingType, PropertyType PropertyType, ListingStatus Status,
    decimal Price, decimal? PreviousPrice, decimal AreaM2, decimal PricePerM2,
    int Bedrooms, int Bathrooms, int? Floor, int? TotalFloors, int? YearBuilt,
    bool HasElevator, bool HasParking, bool IsFurnished,
    string City, string? Neighborhood, string? Address, double? Latitude, double? Longitude,
    bool IsVerified, bool OwnershipChecked, bool IsFeatured, DateTime? VerifiedAt,
    List<string> Features, string? VideoUrl, string? VideoFileUrl, string? VirtualTourUrl,
    List<ImageDto> Images, DateTime CreatedAt, DateTime UpdatedAt,
    decimal? AreaAvgPricePerM2, int? PriceVsAreaPercent, int ComparableCount);

public record ImageDto(int Id, string Url, int SortOrder);

public record VideoDto(string Url);

public record CityStatDto(string City, int Count, decimal AvgPricePerM2);

public record TypeCountDto(PropertyType PropertyType, int Count, decimal MinPrice);

public record SiteStatsDto(int ActiveListings, int VerifiedPercent, decimal? AvgPricePerM2, string? TopCity, int NewThisWeek);

public record ContactInfoDto(string CompanyName, string Phone, string WhatsApp, string Email, string Address,
    string OwnerName, string OwnerPhoto, string OwnerAvatar, string BusinessNumber);

public class PropertyQuery
{
    public ListingType? ListingType { get; set; }
    public PropertyType? PropertyType { get; set; }
    public string? City { get; set; }
    public string? Neighborhood { get; set; }
    public string? Q { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public int? MinBedrooms { get; set; }
    public decimal? MinArea { get; set; }
    public bool? VerifiedOnly { get; set; }
    public bool? Featured { get; set; }
    public bool? PriceDropped { get; set; }
    /// <summary>Map bounds: south,west,north,east</summary>
    public string? Bounds { get; set; }
    public string? Ids { get; set; }
    /// <summary>newest | price_asc | price_desc | ppm_asc | area_desc</summary>
    public string? Sort { get; set; }
    public int? Page { get; set; }
    public int? PageSize { get; set; }
    public int PageOr1 => Math.Max(1, Page ?? 1);
    public int SizeOr(int def, int max) => Math.Clamp(PageSize ?? def, 1, max);
}

public class InquiryRequest
{
    public int? PropertyId { get; set; }
    public InquiryType Type { get; set; } = InquiryType.Contact;
    [Required, StringLength(120, MinimumLength = 2)] public string Name { get; set; } = "";
    [Required, StringLength(40, MinimumLength = 6)] public string Phone { get; set; } = "";
    [EmailAddress, StringLength(160)] public string? Email { get; set; }
    [StringLength(2000)] public string? Message { get; set; }
    public DateTime? PreferredDate { get; set; }
    /// <summary>Site language of the visitor ("sq" or "en"), used for their confirmation e-mail.</summary>
    [StringLength(5)] public string? Lang { get; set; }
    /// <summary>Honeypot field. Real people leave it empty.</summary>
    public string? Website { get; set; }
}

public record LoginRequest([Required] string Email, [Required] string Password);
public record LoginResponse(string Token, DateTime ExpiresAt, string Name, string Email);
public record ChangePasswordRequest([Required] string CurrentPassword, [Required, MinLength(8)] string NewPassword);

public class PropertyUpsertRequest
{
    [Required, StringLength(160, MinimumLength = 3)] public string Title { get; set; } = "";
    [StringLength(160)] public string? TitleEn { get; set; }
    [StringLength(10000)] public string Description { get; set; } = "";
    [StringLength(10000)] public string? DescriptionEn { get; set; }
    public ListingType ListingType { get; set; }
    public PropertyType PropertyType { get; set; }
    public ListingStatus Status { get; set; } = ListingStatus.Draft;
    [Range(0, 100_000_000)] public decimal Price { get; set; }
    [Range(1, 100_000)] public decimal AreaM2 { get; set; }
    [Range(0, 50)] public int Bedrooms { get; set; }
    [Range(0, 50)] public int Bathrooms { get; set; }
    [Range(-5, 200)] public int? Floor { get; set; }
    [Range(0, 200)] public int? TotalFloors { get; set; }
    [Range(1800, 2100)] public int? YearBuilt { get; set; }
    public bool HasElevator { get; set; }
    public bool HasParking { get; set; }
    public bool IsFurnished { get; set; }
    [Required, StringLength(80)] public string City { get; set; } = "";
    [StringLength(80)] public string? Neighborhood { get; set; }
    [StringLength(200)] public string? Address { get; set; }
    [Range(-90, 90)] public double? Latitude { get; set; }
    [Range(-180, 180)] public double? Longitude { get; set; }
    public bool IsVerified { get; set; }
    public bool OwnershipChecked { get; set; }
    public bool IsFeatured { get; set; }
    public List<string> Features { get; set; } = [];
    [Url, StringLength(400)] public string? VideoUrl { get; set; }
    [Url, StringLength(400)] public string? VirtualTourUrl { get; set; }
}

public record AdminPropertyRowDto(
    int Id, string Slug, string Title, ListingType ListingType, PropertyType PropertyType, ListingStatus Status,
    decimal Price, decimal AreaM2, string City, string? Neighborhood, bool IsVerified, bool IsFeatured,
    string? CoverImage, int ImageCount, int OpenInquiries, DateTime UpdatedAt);

public record InquiryDto(
    int Id, InquiryType Type, string Name, string Phone, string? Email, string? Message,
    DateTime? PreferredDate, bool IsHandled, DateTime CreatedAt,
    int? PropertyId, string? PropertyTitle, string? PropertySlug);

public record DashboardDto(int Active, int Drafts, int SoldOrRented, int OpenInquiries, int InquiriesThisWeek, List<InquiryDto> LatestInquiries);

public record ReorderImagesRequest(List<int> ImageIds);
