using DotNetEnv;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using Neo4j.Driver;
using Nutri.Api.Auth;
using Nutri.Api.Configuration;
using Nutri.Api.Repositories;
using Nutri.Api.Services;
using Nutri.Api.Hubs;
using StackExchange.Redis;
using Microsoft.Extensions.FileProviders;

Env.TraversePath().Load();   

static string Required(string name) =>
    Environment.GetEnvironmentVariable(name)
    ?? throw new InvalidOperationException($"Nedostaje {name} u .env fajlu");

static string Optional(string name, string fallback) =>
    Environment.GetEnvironmentVariable(name) is { Length: > 0 } v ? v : fallback;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<EmailSettings>(o =>
{
    o.Host = Optional("SMTP_HOST", "localhost");
    o.Port = int.Parse(Optional("SMTP_PORT", "1025"));
    o.From = Optional("SMTP_FROM", "NutriApp <no-reply@nutriapp.local>");
    o.User = Optional("SMTP_USER", "");
    o.Password = Optional("SMTP_PASSWORD", "");
    o.FrontendUrl = Optional("FRONTEND_URL", "http://localhost:5173");
});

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
builder.Services.AddScoped<IMealRepository, RedisMealRepository>();
builder.Services.AddScoped<IMealService, MealService>();
builder.Services.AddScoped<IAllergyRepository, AllergyRepository>();
builder.Services.AddScoped<IAllergyService, AllergyService>();
builder.Services.AddScoped<IPopularityRepository, RedisPopularityRepository>();
builder.Services.AddScoped<IPopularityService, PopularityService>();
builder.Services.AddSignalR();
builder.Services.AddScoped<ISessionService, SessionService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ILookupRepository, LookupRepository>();
builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IAccountService, AccountService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IAuditService, AuditService>();
builder.Services.AddScoped<ISimilarFoodRepository, SimilarFoodRepository>();
builder.Services.AddScoped<IRecipeRepository, RecipeRepository>();
builder.Services.AddScoped<IRecipeService, RecipeService>();
builder.Services.AddScoped<IAdvisoryRepository, AdvisoryRepository>();
builder.Services.AddScoped<IPlanRepository, PlanRepository>();
builder.Services.AddScoped<IPlanService, PlanService>();
builder.Services.AddScoped<IImageRepository, ImageRepository>();
builder.Services.AddScoped<IImageService, ImageService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IEventPublisher, RedisEventPublisher>();
builder.Services.AddScoped<IMonitorService, MonitorService>();
builder.Services.AddHostedService<MealEventsWorker>();
builder.Services.AddHostedService<NotificationRelay>();
builder.Services.AddScoped<IChatService, ChatService>();
builder.Services
    .AddAuthentication(SessionAuthHandler.Scheme)
    .AddScheme<AuthenticationSchemeOptions, SessionAuthHandler>(SessionAuthHandler.Scheme, null);
builder.Services.AddAuthorization();

builder.Services.AddControllers();

var app = builder.Build();

var uploadsPath = Path.Combine(builder.Environment.ContentRootPath, "uploads");
Directory.CreateDirectory(uploadsPath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsPath),
    RequestPath = "/uploads"
});

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<LiveHub>("/hubs/live");
app.Run();