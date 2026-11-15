using DotNetEnv;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using Neo4j.Driver;
using Nutri.Api.Auth;
using Nutri.Api.Configuration;
using Nutri.Api.Repositories;
using Nutri.Api.Services;
using StackExchange.Redis;

Env.TraversePath().Load();   

static string Required(string name) =>
    Environment.GetEnvironmentVariable(name)
    ?? throw new InvalidOperationException($"Nedostaje {name} u .env fajlu");

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<Neo4jSettings>(o =>
{
    o.Uri = Required("NEO4J_URI");
    o.User = Required("NEO4J_USER");
    o.Password = Required("NEO4J_PASSWORD");
});
builder.Services.Configure<RedisSettings>(o =>
{
    o.ConnectionString =
        $"{Required("REDIS_HOST")}:{Required("REDIS_PORT")},password={Required("REDIS_PASSWORD")}";
});
builder.Services.Configure<SessionSettings>(builder.Configuration.GetSection("Session"));

builder.Services.AddSingleton<IDriver>(sp =>
{
    var s = sp.GetRequiredService<IOptions<Neo4jSettings>>().Value;
    return GraphDatabase.Driver(s.Uri, AuthTokens.Basic(s.User, s.Password));
});
builder.Services.AddSingleton<IConnectionMultiplexer>(sp =>
    ConnectionMultiplexer.Connect(sp.GetRequiredService<IOptions<RedisSettings>>().Value.ConnectionString));

builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IFoodRepository, FoodRepository>();
builder.Services.AddScoped<ISessionService, SessionService>();
builder.Services.AddScoped<IAuthService, AuthService>();

builder.Services
    .AddAuthentication(SessionAuthHandler.Scheme)
    .AddScheme<AuthenticationSchemeOptions, SessionAuthHandler>(SessionAuthHandler.Scheme, null);
builder.Services.AddAuthorization();

builder.Services.AddControllers();

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();