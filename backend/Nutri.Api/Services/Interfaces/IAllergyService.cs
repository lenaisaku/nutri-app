using Nutri.Api.Dtos;

namespace Nutri.Api.Services;

public interface IAllergyService
{
    Task<AllergyCheckDto> CheckAsync(string userId, string foodId);
}
