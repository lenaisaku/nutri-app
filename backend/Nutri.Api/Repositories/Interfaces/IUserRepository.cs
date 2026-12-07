using Nutri.Api.Dtos;
using Nutri.Api.Models;

namespace Nutri.Api.Repositories;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(string id);
    Task<User?> GetByEmailAsync(string email);
    Task<List<User>> GetAllAsync();
    Task CreateAsync(User user);
    Task UpdateProfileAsync(string id, UpdateProfileDto dto);
    Task SetAvatarAsync(string id, string url);
    Task SetRoleAsync(string id, string role);
    Task<CountsDto> GetCountsAsync();

    Task UpdatePasswordAsync(string id, string passwordHash);
    Task UpdateEmailAsync(string id, string email);
    Task<List<string>> GetGoalsAsync(string userId);
    Task<List<string>> GetAllergensAsync(string userId);
    Task SetGoalsAsync(string userId, IEnumerable<string> names);
    Task SetAllergensAsync(string userId, IEnumerable<string> names);

Task<PagedResult<User>> SearchAsync(string q, string role, int page, int pageSize);    Task SetBlockedAsync(string id, bool blocked);
    Task DeleteAsync(string id);

    Task<List<string>> GetIdsAsync(string role);
}