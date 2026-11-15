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