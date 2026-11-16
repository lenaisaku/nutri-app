namespace Nutri.Api.Models;

public static class Roles
{
    public const string User = "User";
    public const string Nutritionist = "Nutritionist";
    public const string PendingNutritionist = "PendingNutritionist";   // ceka odobrenje
    public const string Admin = "Admin";
    public const string Staff = "Admin,Nutritionist";   

    public static readonly string[] Assignable = { User, Nutritionist, Admin };
}