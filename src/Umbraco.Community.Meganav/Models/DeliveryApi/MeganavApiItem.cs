using Umbraco.Cms.Core.Models.DeliveryApi;

namespace Umbraco.Community.Meganav.Models.DeliveryApi;

public class MeganavApiItem
{
    public string? Title { get; set; }

    public string? Url { get; set; }

    public string? Target { get; set; }

    public string? ItemType { get; set; }

    public IApiElement? Settings { get; set; }

    public IEnumerable<MeganavApiItem> Children { get; set; } = [];
}
