namespace Nutri.Api.Models;

public class User
{
    public string Id { get; set; } = "";
    public string Email { get; set; } = "";
    public string Name { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = Roles.User;

    public string? AvatarUrl { get; set; }
    public double? HeightCm { get; set; }
    public double? WeightKg { get; set; }
    public int? BirthYear { get; set; }
    public string? Gender { get; set; }          
    public string? ActivityLevel { get; set; }   
    public int? DailyCalorieGoal { get; set; }

    public bool Blocked { get; set; }
    public string? Credentials { get; set; }   
}