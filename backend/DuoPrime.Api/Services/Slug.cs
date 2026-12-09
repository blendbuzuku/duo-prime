using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace DuoPrime.Api.Services;

public static partial class Slug
{
    public static string From(string text)
    {
        var map = text.ToLowerInvariant().Replace("ë", "e").Replace("ç", "c").Replace("đ", "d");
        var normalized = map.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder();
        foreach (var c in normalized)
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark) sb.Append(c);
        var slug = NonAlnum().Replace(sb.ToString(), "-").Trim('-');
        if (slug.Length > 120) slug = slug[..120].Trim('-');
        return string.IsNullOrEmpty(slug) ? "prona" : slug;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlnum();
}
