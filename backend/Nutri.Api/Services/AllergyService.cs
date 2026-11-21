using Nutri.Api.Dtos;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class AllergyService : IAllergyService
{
    private const int MaxAlternatives = 5;
    private readonly IAllergyRepository _repo;

    public AllergyService(IAllergyRepository repo) => _repo = repo;

    public async Task<AllergyCheckDto> CheckAsync(string userId, string foodId)
    {
        var allergens = await _repo.GetConflictsAsync(userId, foodId);
        if (allergens.Count == 0)
            return new AllergyCheckDto(foodId, false, allergens, new());

        var alternatives = await _repo.GetSafeAlternativesAsync(userId, foodId, MaxAlternatives);
        return new AllergyCheckDto(foodId, true, allergens, alternatives);
    }
}
