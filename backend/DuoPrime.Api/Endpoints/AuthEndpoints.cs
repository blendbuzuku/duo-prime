using System.Security.Claims;
using DuoPrime.Api.Auth;
using DuoPrime.Api.Contracts;
using DuoPrime.Api.Data;
using DuoPrime.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DuoPrime.Api.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var auth = app.MapGroup("/api/auth").WithTags("Auth");

        auth.MapPost("/login", async Task<Results<Ok<LoginResponse>, UnauthorizedHttpResult>> (
            LoginRequest r, AppDbContext db, IPasswordHasher<AdminUser> hasher, TokenService tokens, CancellationToken ct) =>
        {
            var email = (r.Email ?? "").Trim().ToLowerInvariant();
            var user = await db.AdminUsers.FirstOrDefaultAsync(a => a.Email == email, ct);
            if (user is null)
            {
                // Same amount of work as a real check, so response time doesn't reveal which emails exist.
                hasher.VerifyHashedPassword(new AdminUser { Email = email }, DummyHash.Value, r.Password ?? "");
                return TypedResults.Unauthorized();
            }

            var result = hasher.VerifyHashedPassword(user, user.PasswordHash, r.Password ?? "");
            if (result == PasswordVerificationResult.Failed) return TypedResults.Unauthorized();
            if (result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                user.PasswordHash = hasher.HashPassword(user, r.Password!);
                await db.SaveChangesAsync(ct);
            }

            var (token, expires) = tokens.Create(user);
            return TypedResults.Ok(new LoginResponse(token, expires, user.Name, user.Email));
        }).RequireRateLimiting("login");

        auth.MapPost("/change-password", async Task<Results<NoContent, ValidationProblem, UnauthorizedHttpResult>> (
            ChangePasswordRequest r, ClaimsPrincipal principal, AppDbContext db, IPasswordHasher<AdminUser> hasher, CancellationToken ct) =>
        {
            var errors = Validation.Validate(r);
            if (errors.Count > 0) return TypedResults.ValidationProblem(errors);
            if (!int.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? principal.FindFirstValue("sub"), out var id))
                return TypedResults.Unauthorized();
            var user = await db.AdminUsers.FindAsync([id], ct);
            if (user is null || hasher.VerifyHashedPassword(user, user.PasswordHash, r.CurrentPassword) == PasswordVerificationResult.Failed)
                return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["currentPassword"] = ["Current password is wrong."] });
            user.PasswordHash = hasher.HashPassword(user, r.NewPassword);
            await db.SaveChangesAsync(ct);
            return TypedResults.NoContent();
        }).RequireAuthorization(TokenService.AdminRole).RequireRateLimiting("login");
    }

    private static readonly Lazy<string> DummyHash = new(() =>
        new PasswordHasher<AdminUser>().HashPassword(new AdminUser { Email = "x" }, Guid.NewGuid().ToString()));
}
