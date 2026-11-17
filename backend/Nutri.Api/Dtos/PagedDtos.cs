namespace Nutri.Api.Dtos;

public record PagedResult<T>(List<T> Items, long Total, int Page, int PageSize);