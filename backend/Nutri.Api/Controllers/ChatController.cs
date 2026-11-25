using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Dtos;
using Nutri.Api.Models;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/chat")]
public class ChatController : ApiBase
{
    private readonly IChatService _chat;
    public ChatController(IChatService chat) => _chat = chat;

    [HttpGet("partners")]
    public async Task<IActionResult> Partners() =>
        Ok(await _chat.GetPartnersAsync(User.GetUserId(), User.IsInRole(Roles.Nutritionist)));

    [HttpGet("unread")]
    public async Task<IActionResult> Unread() => Ok(new { unread = await _chat.TotalUnreadAsync(User.GetUserId()) });

    [HttpGet("{otherId}")]
    public async Task<IActionResult> Messages(string otherId)
    {
        var (list, error) = await _chat.GetMessagesAsync(User.GetUserId(), otherId);
        return error is null ? Ok(list) : Fail(error);
    }

    [HttpPost("{otherId}")]
    public async Task<IActionResult> Send(string otherId, SendChatDto dto)
    {
        var (msg, error) = await _chat.SendAsync(User.GetUserId(), otherId, dto.Text);
        return error is null ? Ok(msg) : Fail(error);
    }

    [HttpPost("{otherId}/read")]
    public async Task<IActionResult> Read(string otherId)
    {
        await _chat.MarkReadAsync(User.GetUserId(), otherId);
        return NoContent();
    }
}