using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface ILookupRepository
{
    Task<LookupsDto> GetAllAsync();

    Task<List<LookupItemDto>?> ListAsync(string kind);        // null = nepoznat kind
    Task<string?> AddAsync(string kind, string name, List<string>? nutrients, int? calorieAdjust);
Task<string?> UpdateCalorieAdjustAsync(string kind, string name, int percent);
    Task<string?> RenameAsync(string kind, string oldName, string newName);
    Task<string?> UpdateNutrientsAsync(string kind, string name, List<string>? nutrients);
    Task<string?> DeleteAsync(string kind, string name);
}