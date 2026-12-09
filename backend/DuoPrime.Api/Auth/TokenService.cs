using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DuoPrime.Api.Domain;
using Microsoft.IdentityModel.Tokens;

namespace DuoPrime.Api.Auth;

public class JwtOptions
{
    public string Issuer { get; set; } = "DuoPrime";
    public string Audience { get; set; } = "DuoPrime";
    /// <summary>At least 32 characters. Set it with an environment variable or user secrets, never in git.</summary>
    public string Key { get; set; } = "";
    public int ExpiryHours { get; set; } = 12;
}

public class TokenService(Microsoft.Extensions.Options.IOptions<JwtOptions> options)
{
    public const string AdminRole = "Admin";

    public (string Token, DateTime ExpiresAt) Create(AdminUser user)
    {
        var o = options.Value;
        var expires = DateTime.UtcNow.AddHours(o.ExpiryHours);
        var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(o.Key)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: o.Issuer,
            audience: o.Audience,
            claims:
            [
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim(ClaimTypes.Role, AdminRole),
            ],
            expires: expires,
            signingCredentials: creds);
        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }
}
