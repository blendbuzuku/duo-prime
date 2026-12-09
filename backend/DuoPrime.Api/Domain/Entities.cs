namespace DuoPrime.Api.Domain;

public enum ListingType { Sale, Rent }

public enum PropertyType { Apartment, House, Villa, Office, Commercial, Land, Garage }

public enum ListingStatus { Draft, Active, Reserved, Sold, Rented }

public enum InquiryType { Contact, Viewing }

public class Property
{
    public int Id { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public string? TitleEn { get; set; }
    public string Description { get; set; } = "";
    public string? DescriptionEn { get; set; }

    public ListingType ListingType { get; set; }
    public PropertyType PropertyType { get; set; }
    public ListingStatus Status { get; set; } = ListingStatus.Draft;

    public decimal Price { get; set; }
    /// <summary>Set automatically when the price goes down, so the site can show "price dropped".</summary>
    public decimal? PreviousPrice { get; set; }
    public decimal AreaM2 { get; set; }
    public int Bedrooms { get; set; }
    public int Bathrooms { get; set; }
    public int? Floor { get; set; }
    public int? TotalFloors { get; set; }
    public int? YearBuilt { get; set; }
    public bool HasElevator { get; set; }
    public bool HasParking { get; set; }
    public bool IsFurnished { get; set; }

    public required string City { get; set; }
    public string? Neighborhood { get; set; }
    public string? Address { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }

    /// <summary>Checked in person by the DUO PRIME team.</summary>
    public bool IsVerified { get; set; }
    /// <summary>Ownership certificate checked in the Cadastre (Kadastra).</summary>
    public bool OwnershipChecked { get; set; }
    public bool IsFeatured { get; set; }

    public List<string> Features { get; set; } = [];
    public string? VideoUrl { get; set; }
    /// <summary>Video file uploaded by the admin (MP4, WebM or MOV), served from /uploads.</summary>
    public string? VideoFileUrl { get; set; }
    public string? VirtualTourUrl { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? VerifiedAt { get; set; }

    public List<PropertyImage> Images { get; set; } = [];
    public List<Inquiry> Inquiries { get; set; } = [];
}

public class PropertyImage
{
    public int Id { get; set; }
    public int PropertyId { get; set; }
    public Property? Property { get; set; }
    public required string Url { get; set; }
    public string? FileName { get; set; }
    public int SortOrder { get; set; }
}

public class Inquiry
{
    public int Id { get; set; }
    public int? PropertyId { get; set; }
    public Property? Property { get; set; }
    public InquiryType Type { get; set; }
    public required string Name { get; set; }
    public required string Phone { get; set; }
    public string? Email { get; set; }
    public string? Message { get; set; }
    public DateTime? PreferredDate { get; set; }
    public bool IsHandled { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class AdminUser
{
    public int Id { get; set; }
    public required string Email { get; set; }
    public string PasswordHash { get; set; } = "";
    public string Name { get; set; } = "Admin";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
