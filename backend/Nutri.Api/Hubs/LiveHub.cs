using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Nutri.Api.Hubs;

// WebSocket konekcija. Server salje dogadjaj:
//   "popularUpdated" (svima) - nova rang lista namirnica
[Authorize]
public class LiveHub : Hub { }
