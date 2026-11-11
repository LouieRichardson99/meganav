using System.Text.Json.Serialization;

namespace Umbraco.Community.Meganav.Models;

internal class MeganavItemType
{
    [JsonPropertyName("id")]
    public Guid Id { get; set; }

    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("alias")]
    public string Alias { get; set; } = string.Empty;

    [JsonPropertyName("icon")]
    public string? Icon { get; set; }

    [JsonPropertyName("settingsType")]
    public Guid? SettingsType { get; set; }

    [JsonPropertyName("allowAtRoot")]
    public bool AllowAtRoot { get; set; } = true;

    [JsonPropertyName("allowedTypes")]
    public IEnumerable<Guid> AllowedTypes { get; set; } = [];
}
