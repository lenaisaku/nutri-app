namespace Nutri.Api.Services;

public class ImageService : IImageService
{
    private static readonly Dictionary<string, string> Types = new()
    {
        ["image/jpeg"] = ".jpg",
        ["image/png"] = ".png",
        ["image/webp"] = ".webp"
    };
    private const long MaxBytes = 2_000_000;

    private readonly IWebHostEnvironment _env;
    public ImageService(IWebHostEnvironment env) => _env = env;

    public async Task<string?> SaveAsync(string folder, string name, IFormFile file, string? oldUrl)
    {
        if (file.Length == 0 || file.Length > MaxBytes || !Types.TryGetValue(file.ContentType, out var ext))
            return null;

        var dir = Path.Combine(_env.ContentRootPath, "uploads", folder);
        Directory.CreateDirectory(dir);

        var fileName = $"{name}-{Guid.NewGuid():N}{ext}";
        await using (var fs = File.Create(Path.Combine(dir, fileName)))
            await file.CopyToAsync(fs);

        if (!string.IsNullOrEmpty(oldUrl))
        {
            var old = Path.Combine(dir, Path.GetFileName(oldUrl));
            if (File.Exists(old)) File.Delete(old);
        }
        return $"/uploads/{folder}/{fileName}";
    }
}