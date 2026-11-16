using Nutri.Api.Dtos;

namespace Nutri.Api.Repositories;

public interface ILookupRepository
{
    Task<LookupsDto> GetAllAsync();
}