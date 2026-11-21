namespace Nutri.Api.Models;

public static class Err
{
    public const string NotFound = "Nije pronađeno";
    public const string Forbidden = "Nemaš pravo na ovu akciju";
}

public static class PlanMealTypes
{
    public static readonly string[] All = { "breakfast", "lunch", "dinner", "snack" };
}