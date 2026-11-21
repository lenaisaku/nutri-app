namespace Nutri.Api.Services;

public interface IImageService
{
    Task<string?> SaveAsync(string folder, string name, IFormFile file, string? oldUrl);
}