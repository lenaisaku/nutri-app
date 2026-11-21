using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nutri.Api.Auth;
using Nutri.Api.Dtos;
using Nutri.Api.Services;

namespace Nutri.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/meals")]
public class MealsController : ControllerBase
{
    private readonly IMealService _meals;
    public MealsController(IMealService meals) => _meals = meals;

   
    [HttpGet]
    public async Task<IActionResult> GetDay([FromQuery] string date)
    {
        var (day, error) = await _meals.GetDayAsync(User.GetUserId(), date);
        return error is null ? Ok(day) : BadRequest(new { message = error });
    }

   
    [HttpGet("week")]
    public async Task<IActionResult> GetWeek([FromQuery] string start)
    {
        var (week, error) = await _meals.GetWeekAsync(User.GetUserId(), start);
        return error is null ? Ok(week) : BadRequest(new { message = error });
    }

    [HttpPost]
    public async Task<IActionResult> Add(AddMealDto dto)
    {
        var (entry, error) = await _meals.AddAsync(User.GetUserId(), dto);
        return error is null ? Ok(entry) : BadRequest(new { message = error });
    }

    [HttpDelete("{date}/{entryId}")]
    public async Task<IActionResult> Delete(string date, string entryId) =>
        await _meals.DeleteAsync(User.GetUserId(), date, entryId) ? NoContent() : NotFound();
}
