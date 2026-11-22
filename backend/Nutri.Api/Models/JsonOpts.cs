using System.Text.Json;

namespace Nutri.Api.Models;

public static class JsonOpts
{
    public static readonly JsonSerializerOptions Web = new(JsonSerializerDefaults.Web);
}