using System.Text.Json.Serialization;
using Umbraco.Cms.Core;

namespace Umbraco.Community.Meganav.Models;

internal class MeganavEntity
{
    [JsonPropertyName("title")]
    public string? Title { get; set; }

    [JsonPropertyName("url")]
    public string? Url { get; set; }

    [JsonPropertyName("target")]
    public string? Target { get; set; }

    [JsonPropertyName("visible")]
    public bool Visible { get; set; } = true;

    [JsonPropertyName("udi")]
    public GuidUdi? Udi { get; set; }

    [JsonPropertyName("itemTypeId")]
    public Guid? ItemTypeId { get; set; }

    [JsonPropertyName("settings")]
    public IDictionary<string, object?>? Settings { get; set; }

    [JsonPropertyName("children")]
    public IEnumerable<MeganavEntity>? Children { get; set; } = [];
}
