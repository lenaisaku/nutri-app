namespace Nutri.Api.Configuration;

public class Neo4jSettings
{
    public string Uri { get; set; } = "";
    public string User { get; set; } = "";
    public string Password { get; set; } = "";
}

public class RedisSettings
{
    public string ConnectionString { get; set; } = "";
}

public class SessionSettings
{
    public int TtlHours { get; set; } = 2;
}

public class EmailSettings
{
    public string Host { get; set; } = "localhost";
    public int Port { get; set; } = 1025;
    public string From { get; set; } = "NutriApp <no-reply@nutriapp.local>";
    public string User { get; set; } = "";
    public string Password { get; set; } = "";
    public string FrontendUrl { get; set; } = "http://localhost:5173";
}