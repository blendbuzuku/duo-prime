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

        // Older dev databases only had apartments and houses: add the other property types once.
        if (config.GetValue<bool>("Seed:SampleData") && !await db.Properties.AnyAsync(p => p.PropertyType == PropertyType.Land))
        {
            db.Properties.AddRange(OtherTypeSamples());
            await db.SaveChangesAsync();
            logger.LogInformation("Added sample land, villa, office and shop listings.");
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

    /// <summary>Sample land plots, villas, offices, shops and a garage, so every property type shows on the site.</summary>
    private static IEnumerable<Property> OtherTypeSamples()
    {
        var now = DateTime.UtcNow;
        // type, listing, sq label, en label, city, hood, lat, lng, area, price, beds, baths, features, images, sq desc, en desc
        var rows = new (PropertyType Type, ListingType Lt, string Sq, string En, string City, string Hood, double Lat, double Lng,
                        decimal Area, decimal Price, int Beds, int Baths, string[] Feat, string[] Img, string DescSq, string DescEn)[]
        {
            (PropertyType.Land, ListingType.Sale, "Truall 12 ari", "12 ares building plot", "Prishtina", "Lagjja e Spitalit", 42.6420, 21.1760, 1200, 228000, 0, 0,
                ["Leje ndërtimi", "Qasje në rrugë", "Rrymë", "Ujë", "Kanalizim"], ["land-1", "land-2"],
                "Truall ndërtimi me leje për objekt banimi deri në P+4. Qasje direkte në rrugë të asfaltuar, rrymë dhe ujë në parcelë.",
                "Building plot with a permit for a residential block up to ground + 4 floors. Direct access to a paved road, power and water on the plot."),
            (PropertyType.Land, ListingType.Sale, "Tokë bujqësore 45 ari", "45 ares farmland", "Ferizaj", "Softaj", 42.3880, 21.1320, 4500, 67500, 0, 0,
                ["Qasje në rrugë", "Ujitje", "Tokë pjellore"], ["land-2", "land-1"],
                "Tokë bujqësore e rrafshët, e përshtatshme për pemishte ose serra. Rrugë e asfaltuar 50 m larg.",
                "Flat farmland, good for an orchard or greenhouses. Paved road 50 m away."),
            (PropertyType.Land, ListingType.Sale, "Truall 6 ari", "6 ares plot", "Prizren", "Arbana", 42.2235, 20.7505, 600, 54000, 0, 0,
                ["Leje ndërtimi", "Qasje në rrugë", "Rrymë", "Pamje nga qyteti"], ["land-1", "land-2"],
                "Parcelë për shtëpi familjare me pamje nga Kalaja. Lagje e qetë, të gjitha shërbimet afër.",
                "Plot for a family house with a view of the fortress. Quiet area, all services nearby."),
            (PropertyType.Land, ListingType.Sale, "Truall 20 ari", "20 ares plot", "Peja", "Karagaq", 42.6660, 20.2700, 2000, 110000, 0, 0,
                ["Qasje në rrugë", "Rrymë", "Ujë"], ["land-2", "land-1"],
                "Truall në hyrje të Rugovës, ideal për vilë ose turizëm. Dokumentacioni i rregullt në Kadastër.",
                "Plot at the entrance to Rugova, ideal for a villa or tourism. Paperwork in order at the Cadastre."),
            (PropertyType.Villa, ListingType.Sale, "Vilë me pishinë", "Villa with pool", "Prishtina", "Marigona", 42.6280, 21.1500, 320, 495000, 5, 4,
                ["Pishinë", "Oborr", "Garazh", "Ngrohje qendrore", "Panele solare", "Kamera sigurie"], ["villa-1", "home-4", "home-3"],
                "Vilë moderne në lagje të mbyllur, me pishinë, oborr 8 ari dhe garazh për dy vetura.",
                "Modern villa in a gated area, with a pool, an 8-are garden and a two-car garage."),
            (PropertyType.Villa, ListingType.Rent, "Vilë 4+1", "4-bedroom villa", "Prishtina", "Veternik", 42.6350, 21.1880, 260, 2200, 4, 3,
                ["Oborr", "Garazh", "Kondicioner", "E mobiluar"], ["villa-1", "home-3", "home-4"],
                "Vilë e mobiluar me oborr të madh, e përshtatshme për familje ose ambasadë.",
                "Furnished villa with a large garden, suitable for a family or an embassy."),
            (PropertyType.Office, ListingType.Rent, "Zyrë 140 m²", "140 m² office", "Prishtina", "Qendra", 42.6600, 21.1610, 140, 1900, 0, 2,
                ["Ashensor", "Kondicioner", "Parking", "Recepsion", "Internet optik"], ["office-1", "home-5"],
                "Zyrë open-space në qendër, me pamje nga Bulevardi Nënë Tereza. Gati për hyrje menjëherë.",
                "Open-plan office in the centre with a view of Mother Teresa Boulevard. Ready to move in."),
            (PropertyType.Office, ListingType.Sale, "Zyrë 85 m²", "85 m² office", "Prishtina", "Dardania", 42.6510, 21.1580, 85, 140000, 0, 1,
                ["Ashensor", "Parking", "Kondicioner"], ["office-1", "home-5"],
                "Zyrë në objekt afarist me parking nëntokësor. E përshtatshme për studio, kontabilitet ose klinikë.",
                "Office in a business building with underground parking. Suits a studio, accounting firm or clinic."),
            (PropertyType.Commercial, ListingType.Rent, "Lokal afarist 95 m²", "95 m² shop", "Prishtina", "Qyteza Pejton", 42.6572, 21.1605, 95, 1600, 0, 1,
                ["Vitrinë në rrugë", "Depo", "Kondicioner"], ["shop-1", "office-1"],
                "Lokal përdhes me vitrinë të madhe në rrugë me shumë qarkullim. Ideal për kafe, dyqan ose farmaci.",
                "Ground-floor shop with a large window on a busy street. Ideal for a café, store or pharmacy."),
            (PropertyType.Commercial, ListingType.Sale, "Lokal 120 m²", "120 m² commercial unit", "Gjakova", "Çarshia e Madhe", 42.3830, 20.4290, 120, 156000, 0, 1,
                ["Vitrinë në rrugë", "Depo"], ["shop-1", "office-1"],
                "Lokal në zonën turistike të Çarshisë së Madhe, me qarkullim të lartë gjatë gjithë vitit.",
                "Commercial unit in the Old Bazaar tourist area, with high footfall all year."),
            (PropertyType.Garage, ListingType.Sale, "Garazh nëntokësor", "Underground garage", "Prishtina", "Ulpiana", 42.6530, 21.1700, 16, 14500, 0, 0,
                ["Derë automatike", "Kamera sigurie"], ["home-5", "office-1"],
                "Vend parkimi i mbyllur në garazh nëntokësor, me derë automatike.",
                "Closed parking space in an underground garage with an automatic door."),
        };
        var i = 0;
        foreach (var r in rows)
        {
            i++;
            var isBuilding = r.Type is not (PropertyType.Land or PropertyType.Garage);
            yield return new Property
            {
                Slug = Slug.From($"{r.Sq} {r.Hood} {r.City} t{i}"),
                Title = $"{r.Sq} në {r.Hood}, {r.City}",
                TitleEn = $"{r.En} in {r.Hood}, {r.City}",
                Description = r.DescSq,
                DescriptionEn = r.DescEn,
                ListingType = r.Lt,
                PropertyType = r.Type,
                Status = ListingStatus.Active,
                Price = r.Price,
                AreaM2 = r.Area,
                Bedrooms = r.Beds,
                Bathrooms = r.Baths,
                Floor = r.Type is PropertyType.Office ? 3 + i % 4 : r.Type is PropertyType.Commercial ? 0 : r.Type is PropertyType.Garage ? -1 : null,
                TotalFloors = r.Type is PropertyType.Office or PropertyType.Commercial ? 8 : r.Type is PropertyType.Villa ? 2 : null,
                YearBuilt = isBuilding ? 2012 + i % 12 : null,
                HasElevator = r.Type is PropertyType.Office,
                HasParking = r.Type is PropertyType.Villa or PropertyType.Office,
                IsFurnished = r.Type is PropertyType.Villa && r.Lt == ListingType.Rent,
                City = r.City,
                Neighborhood = r.Hood,
                Latitude = r.Lat,
                Longitude = r.Lng,
                IsVerified = i % 4 != 0,
                OwnershipChecked = true,
                IsFeatured = i is 1 or 5 or 7,
                VerifiedAt = i % 4 != 0 ? now.AddDays(-i) : null,
                Features = [.. r.Feat],
                CreatedAt = now.AddDays(-(i % 9)).AddHours(-i),
                UpdatedAt = now,
                Images = r.Img.Select((img, k) => new PropertyImage { Url = $"/samples/{img}.svg", SortOrder = k }).ToList(),
            };
        }
    }
}
