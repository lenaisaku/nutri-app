using System.ComponentModel.DataAnnotations;

namespace Nutri.Api.Dtos;

public record LookupItemDto(string Name, long Used, List<string>? Nutrients = null);

public record LookupCreateDto(
    [Required, MinLength(2), MaxLength(60)] string Name,
    List<string>? Nutrients);      

public record LookupRenameDto([Required, MinLength(2), MaxLength(60)] string Name);

public record AuditEntryDto(string Id, DateTimeOffset Time, string Actor, string Action, string Target, string Details);
public record LookupNutrientsDto(List<string>? Nutrients);
