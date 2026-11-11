using Umbraco.Cms.Core.Models.PublishedContent;

namespace Umbraco.Community.Meganav.PublishedContent;

internal class PublishedElement : IPublishedElement
{
    public PublishedElement(Guid key, IPublishedContentType contentType)
    {
        Key = key;
        ContentType = contentType;
    }

    public Guid Key { get; }

    public IPublishedContentType ContentType { get; }

    public IEnumerable<IPublishedProperty> Properties { get; set; } = [];

    public IPublishedProperty? GetProperty(string alias)
    {
        return Properties.FirstOrDefault(x => x.Alias == alias);
    }
}
