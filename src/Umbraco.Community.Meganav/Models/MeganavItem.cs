using System.Text.Json.Serialization;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Models.PublishedContent;

namespace Umbraco.Community.Meganav.Models;

public class MeganavItem
{
    [JsonPropertyName("title")]
    public string? Title { get; set; }

    [JsonPropertyName("url")]
    public string? Url { get; set; }

    [JsonPropertyName("target")]
    public string? Target { get; set; }

    [JsonPropertyName("level")]
    public int Level { get; set; }

    [JsonPropertyName("itemType")]
    public string? ItemType { get; set; }

    [JsonPropertyName("udi")]
    public GuidUdi? Udi { get; set; }

    [JsonPropertyName("settings")]
    public IPublishedElement? Settings { get; set; }

    [JsonPropertyName("children")]
    public IEnumerable<MeganavItem> Children { get; set; } = [];
}
