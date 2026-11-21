using Microsoft.AspNetCore.SignalR;
using Nutri.Api.Dtos;
using Nutri.Api.Hubs;
using Nutri.Api.Repositories;

namespace Nutri.Api.Services;

public class PopularityService : IPopularityService
{
    private const int BroadcastSize = 10;
    private readonly IPopularityRepository _repo;
    private readonly IHubContext<LiveHub> _hub;

    public PopularityService(IPopularityRepository repo, IHubContext<LiveHub> hub)
    {
        _repo = repo;
        _hub = hub;
    }

    public async Task RecordAsync(string foodId, string name)
    {
        await _repo.IncrementAsync(foodId, name);
        var top = await _repo.TopAsync(BroadcastSize);
        await _hub.Clients.All.SendAsync("popularUpdated", top);
    }

    public Task<List<PopularFoodDto>> GetTopAsync(int count) =>
        _repo.TopAsync(Math.Clamp(count, 1, 50));
}
