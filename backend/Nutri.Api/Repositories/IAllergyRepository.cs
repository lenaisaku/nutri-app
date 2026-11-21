using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface IAllergyRepository
{
    // alergeni iz profila korisnika koje namirnica sadrzi
    Task<List<string>> GetConflictsAsync(string userId, string foodId);

    // namirnice koje korisnik sme da jede, slicne zadatoj
    Task<List<AlternativeDto>> GetSafeAlternativesAsync(string userId, string foodId, int limit);
}
