using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IProfileService
{
    Task<ProfileDto?> GetAsync(string userId);
    Task<ProfileDto?> UpdateAsync(string userId, UpdateProfileDto dto);
    Task SavePreferencesAsync(string userId, PreferencesDto dto);
    Task<string?> SaveAvatarAsync(string userId, IFormFile file);   // null = nevalidan fajl
}