using Nutri.Api.Dtos;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class ProfileService : IProfileService
{
    private static readonly Dictionary<string, string> AllowedTypes = new()
    {
        ["image/jpeg"] = ".jpg",
        ["image/png"] = ".png",
        ["image/webp"] = ".webp"
    };
    private const long MaxAvatarBytes = 2_000_000;

    private readonly IUserRepository _users;
    private readonly IWebHostEnvironment _env;

    public ProfileService(IUserRepository users, IWebHostEnvironment env)
    {
        _users = users;
        _env = env;
    }

    public async Task<ProfileDto?> GetAsync(string userId)
    {
        var u = await _users.GetByIdAsync(userId);
        if (u is null) return null;
        var goals = await _users.GetGoalsAsync(userId);
        var allergens = await _users.GetAllergensAsync(userId);
        return new ProfileDto(u.Id, u.Name, u.Email, u.Role, u.AvatarUrl,
            u.HeightCm, u.WeightKg, u.BirthYear, u.Gender, u.ActivityLevel,
            u.DailyCalorieGoal, goals, allergens);
    }

    public async Task<ProfileDto?> UpdateAsync(string userId, UpdateProfileDto dto)
    {
        await _users.UpdateProfileAsync(userId, dto with { Name = dto.Name.Trim() });
        return await GetAsync(userId);
    }

    public async Task SavePreferencesAsync(string userId, PreferencesDto dto)
    {
        await _users.SetGoalsAsync(userId, dto.Goals);
        await _users.SetAllergensAsync(userId, dto.Allergens);
    }

    public async Task<string?> SaveAvatarAsync(string userId, IFormFile file)
    {
        if (file.Length == 0 || file.Length > MaxAvatarBytes ||
            !AllowedTypes.TryGetValue(file.ContentType, out var ext))
            return null;

        var user = await _users.GetByIdAsync(userId);
        if (user is null) return null;

        var dir = Path.Combine(_env.ContentRootPath, "uploads", "avatars");
        Directory.CreateDirectory(dir);

        var fileName = $"{userId}-{Guid.NewGuid():N}{ext}";
        await using (var fs = File.Create(Path.Combine(dir, fileName)))
            await file.CopyToAsync(fs);

        if (!string.IsNullOrEmpty(user.AvatarUrl))
        {
            var old = Path.Combine(dir, Path.GetFileName(user.AvatarUrl));
            if (File.Exists(old)) File.Delete(old);
        }

        var url = $"/uploads/avatars/{fileName}";
        await _users.SetAvatarAsync(userId, url);
        return url;
    }
}