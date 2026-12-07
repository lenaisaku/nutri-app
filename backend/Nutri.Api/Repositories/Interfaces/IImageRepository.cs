namespace Nutri.Api.Repositories;

public interface IImageRepository
{
    Task<(bool Exists, string? Url)> GetAsync(string kind, string id);
    Task SetAsync(string kind, string id, string url);
}