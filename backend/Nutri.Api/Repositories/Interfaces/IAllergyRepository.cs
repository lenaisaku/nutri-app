using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface IAllergyRepository
{
    Task<List<string>> GetConflictsAsync(string userId, string foodId);

    Task<List<AlternativeDto>> GetSafeAlternativesAsync(string userId, string foodId, int limit);
}
