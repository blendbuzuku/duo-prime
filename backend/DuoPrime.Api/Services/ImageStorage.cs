namespace DuoPrime.Api.Services;

public class ImageStorageOptions
{
    /// <summary>Folder where uploaded photos are saved. Relative paths are relative to the app folder.</summary>
    public string UploadsPath { get; set; } = "uploads";
    public long MaxFileBytes { get; set; } = 10 * 1024 * 1024;
    /// <summary>Largest video allowed. Default 500 MB.</summary>
    public long MaxVideoBytes { get; set; } = 500L * 1024 * 1024;
}

public class ImageStorage(IWebHostEnvironment env, Microsoft.Extensions.Options.IOptions<ImageStorageOptions> options)
{
    private static readonly Dictionary<string, byte[][]> Signatures = new()
    {
        [".jpg"] = [[0xFF, 0xD8, 0xFF]],
        [".png"] = [[0x89, 0x50, 0x4E, 0x47]],
        [".webp"] = [[0x52, 0x49, 0x46, 0x46]],
    };

    public string RootPath
    {
        get
        {
            var p = options.Value.UploadsPath;
            return Path.IsPathRooted(p) ? p : Path.Combine(env.ContentRootPath, p);
        }
    }

    public long MaxFileBytes => options.Value.MaxFileBytes;
    public long MaxVideoBytes => options.Value.MaxVideoBytes;

    /// <summary>Checks the file really is a JPG, PNG or WebP image, then saves it with a random name.</summary>
    public async Task<(string Url, string FileName)> SaveAsync(IFormFile file, int propertyId, CancellationToken ct)
    {
        if (file.Length == 0 || file.Length > MaxFileBytes)
            throw new InvalidDataException($"Çdo foto duhet të jetë më e vogël se {MaxFileBytes / 1024 / 1024} MB.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext == ".jpeg") ext = ".jpg";
        if (!Signatures.TryGetValue(ext, out var sigs))
            throw new InvalidDataException("Lejohen vetëm foto JPG, PNG dhe WebP.");

        await using (var head = file.OpenReadStream())
        {
            var buf = new byte[12];
            var read = await head.ReadAsync(buf, ct);
            var ok = sigs.Any(s => read >= s.Length && buf.AsSpan(0, s.Length).SequenceEqual(s));
            if (ext == ".webp") ok = ok && read >= 12 && buf[8] == 'W' && buf[9] == 'E' && buf[10] == 'B' && buf[11] == 'P';
            if (!ok) throw new InvalidDataException("Ky skedar nuk është foto e vlefshme.");
        }

        var folder = Path.Combine(RootPath, propertyId.ToString());
        Directory.CreateDirectory(folder);
        var name = $"{Guid.NewGuid():N}{ext}";
        await using (var target = File.Create(Path.Combine(folder, name)))
        await using (var src = file.OpenReadStream())
            await src.CopyToAsync(target, ct);

        return ($"/uploads/{propertyId}/{name}", name);
    }

    /// <summary>Checks the file really is an MP4, MOV or WebM video, then saves it with a random name.</summary>
    public async Task<string> SaveVideoAsync(IFormFile file, int propertyId, CancellationToken ct)
    {
        if (file.Length == 0 || file.Length > MaxVideoBytes)
            throw new InvalidDataException($"Videoja duhet të jetë më e vogël se {MaxVideoBytes / 1024 / 1024} MB.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext == ".m4v") ext = ".mp4";
        if (ext is not (".mp4" or ".mov" or ".webm"))
            throw new InvalidDataException("Lejohen vetëm video MP4, MOV dhe WebM.");

        await using (var head = file.OpenReadStream())
        {
            var buf = new byte[12];
            var read = await head.ReadAsync(buf, ct);
            // MP4 and MOV have "ftyp" at byte 4 (some MOV files start with "moov", "wide" or "mdat"); WebM starts with the EBML header.
            var box = read >= 8 ? System.Text.Encoding.ASCII.GetString(buf, 4, 4) : "";
            var ok = ext == ".webm"
                ? read >= 4 && buf[0] == 0x1A && buf[1] == 0x45 && buf[2] == 0xDF && buf[3] == 0xA3
                : box is "ftyp" or "moov" or "wide" or "mdat" or "free";
            if (!ok) throw new InvalidDataException("Ky skedar nuk është video e vlefshme.");
        }

        var folder = Path.Combine(RootPath, propertyId.ToString());
        Directory.CreateDirectory(folder);
        // Browsers play .mov files from iPhones fine when served as MP4, so keep one extension for both.
        var name = $"video-{Guid.NewGuid():N}{(ext == ".webm" ? ".webm" : ".mp4")}";
        await using (var target = File.Create(Path.Combine(folder, name)))
        await using (var src = file.OpenReadStream())
            await src.CopyToAsync(target, ct);
        return $"/uploads/{propertyId}/{name}";
    }

    public void Delete(string url)
    {
        if (!url.StartsWith("/uploads/")) return;
        var relative = url["/uploads/".Length..].Replace('/', Path.DirectorySeparatorChar);
        var full = Path.GetFullPath(Path.Combine(RootPath, relative));
        if (!full.StartsWith(Path.GetFullPath(RootPath))) return;
        if (File.Exists(full)) File.Delete(full);
    }

    public void DeleteFolder(int propertyId)
    {
        var folder = Path.Combine(RootPath, propertyId.ToString());
        if (Directory.Exists(folder)) Directory.Delete(folder, true);
    }
}
