using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Nutri.Api.Hubs;


[Authorize]
public class LiveHub : Hub { }
