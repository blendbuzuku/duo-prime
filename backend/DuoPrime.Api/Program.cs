using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using DuoPrime.Api.Auth;
using DuoPrime.Api.Data;
using DuoPrime.Api.Domain;
using DuoPrime.Api.Endpoints;
using DuoPrime.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;
// Secrets (e-mail password, production keys) can live in appsettings.Local.json, which git ignores.
config.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

// ---- Database ----
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseNpgsql(config.GetConnectionString("Default")
                ?? throw new InvalidOperationException("Missing ConnectionStrings:Default")));

// ---- Options ----
builder.Services.Configure<JwtOptions>(config.GetSection("Jwt"));
builder.Services.Configure<ImageStorageOptions>(config.GetSection("Storage"));
builder.Services.Configure<CompanyOptions>(config.GetSection("Company"));

// ---- Services ----
builder.Services.AddMemoryCache();
builder.Services.AddScoped<MarketStats>();
builder.Services.AddSingleton<ImageStorage>();
builder.Services.Configure<EmailOptions>(config.GetSection("Email"));
builder.Services.AddSingleton<InquiryMailer>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<InquiryMailer>());
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<IPasswordHasher<AdminUser>, PasswordHasher<AdminUser>>();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// ---- Admin login (JWT) ----
var jwt = config.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
if (string.IsNullOrWhiteSpace(jwt.Key) || jwt.Key.Length < 32)
    throw new InvalidOperationException("Jwt:Key must be set and at least 32 characters long. See README.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false;
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = jwt.Issuer,
            ValidAudience = jwt.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
            ValidateIssuerSigningKey = true,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            RoleClaimType = System.Security.Claims.ClaimTypes.Role,
            NameClaimType = System.Security.Claims.ClaimTypes.Name,
        };
    });
builder.Services.AddAuthorizationBuilder()
    .AddPolicy(TokenService.AdminRole, p => p.RequireRole(TokenService.AdminRole));

// ---- Abuse protection ----
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 8, Window = TimeSpan.FromMinutes(5) }));
    o.AddPolicy("inquiries", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(10) }));
});

// ---- CORS (only needed when the Angular app is hosted on a different domain) ----
var origins = config.GetSection("Cors:Origins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));

builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    o.KnownIPNetworks.Clear();
    o.KnownProxies.Clear();
});

var app = builder.Build();

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment()) app.MapOpenApi();
else app.UseHsts();

// Uploaded listing photos
var storage = app.Services.GetRequiredService<ImageStorage>();
Directory.CreateDirectory(storage.RootPath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(storage.RootPath),
    RequestPath = "/uploads",
    OnPrepareResponse = c => c.Context.Response.Headers.CacheControl = "public,max-age=604800",
});

// Built Angular app (optional): copy the "frontend/dist/frontend/browser" output into wwwroot to serve both from one place.
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).WithTags("Health");
app.MapPublicEndpoints();
app.MapAuthEndpoints();
app.MapAdminEndpoints();

// Angular routes (e.g. /prona/xyz) fall back to index.html when the app is served from wwwroot.
if (File.Exists(Path.Combine(app.Environment.WebRootPath ?? "wwwroot", "index.html")))
    app.MapFallbackToFile("index.html");

await DbSeeder.SeedAsync(app.Services, config, app.Logger);

app.Run();

public partial class Program;
