using System.Text.Json.Serialization;

namespace Umbraco.Community.Meganav.Models;

internal class MeganavEditorItem
{
    [JsonPropertyName("title")]
    public string? Title { get; set; }

    [JsonPropertyName("target")]
    public string? Target { get; set; }

    [JsonPropertyName("type")]
    public string? Type { get; set; }

    [JsonPropertyName("unique")]
    public Guid? Unique { get; set; }

    [JsonPropertyName("url")]
    public string? Url { get; set; }

    [JsonPropertyName("visible")]
    public bool Visible { get; set; } = true;

    [JsonPropertyName("itemTypeId")]
    public Guid? ItemTypeId { get; set; }

    [JsonPropertyName("settings")]
    public IDictionary<string, object?>? Settings { get; set; }

    [JsonPropertyName("children")]
    public IEnumerable<MeganavEditorItem>? Children { get; set; } = [];

    [JsonPropertyName("name")]
    public string? Name { get; set; }

    [JsonPropertyName("icon")]
    public string? Icon { get; set; }

    [JsonPropertyName("state")]
    public string? State { get; set; }
}
