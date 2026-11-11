using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Community.Meganav.Models;

namespace Umbraco.Community.Meganav.PropertyEditors;

internal class MeganavConfiguration
{
    [ConfigurationField("itemTypes")]
    public IEnumerable<MeganavItemType> ItemTypes { get; set; } = [];

    [ConfigurationField("maxItems")]
    public int? MaxItems { get; set; }
}
