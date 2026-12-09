using DuoPrime.Api.Domain;
using DuoPrime.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DuoPrime.Api.Data;

public static class DbSeeder
{
    /// <summary>
    /// Applies database migrations, creates the first admin account from configuration,
    /// and (only when Seed:SampleData is true) adds demo listings so the site isn't empty.
    /// </summary>
    public static async Task SeedAsync(IServiceProvider services, IConfiguration config, ILogger logger)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();

        if (!await db.AdminUsers.AnyAsync())
        {
            var email = config["Admin:Email"];
            var password = config["Admin:Password"];
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            {
                logger.LogWarning("No admin account exists. Set Admin:Email and Admin:Password and restart to create one.");
            }
            else
            {
                var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AdminUser>>();
                var admin = new AdminUser { Email = email.Trim().ToLowerInvariant(), Name = config["Admin:Name"] ?? "Admin" };
                admin.PasswordHash = hasher.HashPassword(admin, password);
                db.AdminUsers.Add(admin);
                await db.SaveChangesAsync();
                logger.LogInformation("Created admin account {Email}.", admin.Email);
            }
        }

        if (config.GetValue<bool>("Seed:SampleData") && !await db.Properties.AnyAsync())
        {
            db.Properties.AddRange(SampleProperties());
            await db.SaveChangesAsync();
            logger.LogInformation("Added sample listings.");
        }
    }

    private static IEnumerable<Property> SampleProperties()
    {
        var rnd = new Random(7);
        // City, neighbourhood, lat, lng, base €/m² for sale
        (string City, string Hood, double Lat, double Lng, int Ppm)[] areas =
        [
            ("Prishtina", "Arbëria", 42.6688, 21.1530, 1650),
            ("Prishtina", "Ulpiana", 42.6535, 21.1690, 1450),
            ("Prishtina", "Qyteza Pejton", 42.6575, 21.1600, 1600),
            ("Prishtina", "Kodra e Diellit", 42.6555, 21.1835, 1200),
            ("Prishtina", "Dardania", 42.6500, 21.1590, 1350),
            ("Prizren", "Qendra", 42.2139, 20.7397, 950),
            ("Peja", "Qendra", 42.6593, 20.2883, 780),
            ("Ferizaj", "Qendra", 42.3702, 21.1553, 720),
            ("Gjakova", "Qendra", 42.3803, 20.4308, 700),
        ];
        string[] streets = ["Rruga Agim Ramadani", "Rruga Garibaldi", "Rruga Fehmi Agani", "Rruga Rexhep Luci", "Bulevardi Bill Clinton", "Rruga UÇK", "Rruga Luan Haradinaj", "Rruga Ilir Konushevci"];
        string[] featurePool = ["Ballkon", "Ngrohje qendrore", "Kondicioner", "Depo", "Pamje nga qyteti", "Kuzhinë e pajisur", "Dyer të blinduara", "Interfon me video", "Dritare PVC", "Afër shkollës"];
        var images = Enumerable.Range(1, 6).Select(i => $"/samples/home-{i}.svg").ToArray();
        var now = DateTime.UtcNow;
        var list = new List<Property>();
        var n = 0;

        foreach (var a in areas)
        {
            var perArea = a.City == "Prishtina" ? 4 : 3;
            for (var i = 0; i < perArea; i++, n++)
            {
                var isRent = a.City == "Prishtina" && i == 3;
                var type = i == 2 && a.City != "Prishtina" ? PropertyType.House : PropertyType.Apartment;
                var beds = type == PropertyType.House ? 3 + rnd.Next(2) : 1 + rnd.Next(3);
                var area = type == PropertyType.House ? 140 + rnd.Next(80) : 45 + beds * 22 + rnd.Next(15);
                var ppm = a.Ppm * (0.85 + rnd.NextDouble() * 0.3) * (type == PropertyType.House ? 0.8 : 1);
                var price = isRent ? Math.Round(area * 6.5m / 10) * 10 : Math.Round((decimal)(area * ppm) / 500) * 500;
                var dropped = i == 0 && n % 2 == 0;
                var label = type == PropertyType.House ? "Shtëpi" : $"Banesë {beds}+1";
                var labelEn = type == PropertyType.House ? $"{beds}-bedroom house" : $"{beds}-bedroom apartment";
                var floor = type == PropertyType.House ? (int?)null : 1 + rnd.Next(8);
                list.Add(new Property
                {
                    Slug = Slug.From($"{label} {a.Hood} {a.City} {n + 1}"),
                    Title = $"{label} në {a.Hood}, {a.City}",
                    TitleEn = $"{labelEn} in {a.Hood}, {a.City}",
                    Description = $"{label} e ndritshme me {area} m², {beds} dhoma gjumi dhe pamje të hapur. " +
                                  "Afër shkollave, dyqaneve dhe transportit publik. Dokumentacioni i plotë, gati për kalim pronësie.",
                    DescriptionEn = $"Bright {labelEn.ToLowerInvariant()} with {area} m², {beds} bedroom{(beds == 1 ? "" : "s")} and open views. " +
                                    "Close to schools, shops and public transport. Full paperwork, ready for transfer of ownership.",
                    ListingType = isRent ? ListingType.Rent : ListingType.Sale,
                    PropertyType = type,
                    Status = ListingStatus.Active,
                    Price = price,
                    PreviousPrice = dropped ? price + 5000 : null,
                    AreaM2 = area,
                    Bedrooms = beds,
                    Bathrooms = beds >= 3 ? 2 : 1,
                    Floor = floor,
                    TotalFloors = floor is null ? 2 : floor + rnd.Next(1, 6),
                    YearBuilt = 2008 + rnd.Next(17),
                    HasElevator = type == PropertyType.Apartment,
                    HasParking = rnd.Next(2) == 0,
                    IsFurnished = isRent,
                    City = a.City,
                    Neighborhood = a.Hood,
                    Address = streets[n % streets.Length],
                    Latitude = Math.Round(a.Lat + (rnd.NextDouble() - 0.5) * 0.012, 6),
                    Longitude = Math.Round(a.Lng + (rnd.NextDouble() - 0.5) * 0.016, 6),
                    IsVerified = n % 5 != 4,
                    OwnershipChecked = n % 3 != 2,
                    IsFeatured = n < 6,
                    VerifiedAt = n % 5 != 4 ? now.AddDays(-rnd.Next(1, 20)) : null,
                    Features = featurePool.OrderBy(_ => rnd.Next()).Take(4 + rnd.Next(3)).ToList(),
                    CreatedAt = now.AddDays(-rnd.Next(0, 30)).AddHours(-n),
                    UpdatedAt = now,
                    Images = Enumerable.Range(0, 5).Select(k => new PropertyImage
                    {
                        Url = images[(n + k) % images.Length],
                        SortOrder = k,
                    }).ToList(),
                });
            }
        }
        return list;
    }
}
