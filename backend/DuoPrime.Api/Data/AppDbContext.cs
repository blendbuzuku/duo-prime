using DuoPrime.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace DuoPrime.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<PropertyImage> PropertyImages => Set<PropertyImage>();
    public DbSet<Inquiry> Inquiries => Set<Inquiry>();
    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Property>(e =>
        {
            e.HasIndex(p => p.Slug).IsUnique();
            e.HasIndex(p => new { p.Status, p.ListingType, p.City });
            e.Property(p => p.Slug).HasMaxLength(160);
            e.Property(p => p.Title).HasMaxLength(160);
            e.Property(p => p.TitleEn).HasMaxLength(160);
            e.Property(p => p.City).HasMaxLength(80);
            e.Property(p => p.Neighborhood).HasMaxLength(80);
            e.Property(p => p.Address).HasMaxLength(200);
            e.Property(p => p.Price).HasPrecision(14, 2);
            e.Property(p => p.PreviousPrice).HasPrecision(14, 2);
            e.Property(p => p.AreaM2).HasPrecision(10, 2);
            e.Property(p => p.ListingType).HasConversion<string>().HasMaxLength(20);
            e.Property(p => p.PropertyType).HasConversion<string>().HasMaxLength(20);
            e.Property(p => p.Status).HasConversion<string>().HasMaxLength(20);
            e.HasMany(p => p.Images).WithOne(i => i.Property!).HasForeignKey(i => i.PropertyId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(p => p.Inquiries).WithOne(i => i.Property).HasForeignKey(i => i.PropertyId).OnDelete(DeleteBehavior.SetNull);
        });
        b.Entity<PropertyImage>(e => e.Property(i => i.Url).HasMaxLength(400));
        b.Entity<Inquiry>(e =>
        {
            e.Property(i => i.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(i => i.Name).HasMaxLength(120);
            e.Property(i => i.Phone).HasMaxLength(40);
            e.Property(i => i.Email).HasMaxLength(160);
            e.Property(i => i.Message).HasMaxLength(2000);
            e.HasIndex(i => i.CreatedAt);
        });
        b.Entity<AdminUser>(e =>
        {
            e.HasIndex(a => a.Email).IsUnique();
            e.Property(a => a.Email).HasMaxLength(160);
        });
    }
}
