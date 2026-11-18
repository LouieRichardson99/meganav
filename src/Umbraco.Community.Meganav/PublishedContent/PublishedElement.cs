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

#if NET10_0_OR_GREATER
    // Umbraco 18 members. Virtual so the net10.0 build, compiled against 17, still implements IPublishedElement on 18.
    public virtual int Id { get; }

    public virtual string Name { get; } = string.Empty;

    public virtual int SortOrder { get; }

    public virtual int CreatorId { get; }

    public virtual DateTime CreateDate { get; }

    public virtual int WriterId { get; }

    public virtual DateTime UpdateDate { get; }

    public virtual IReadOnlyDictionary<string, PublishedCultureInfo> Cultures { get; } = new Dictionary<string, PublishedCultureInfo>();

    public virtual PublishedItemType ItemType { get; } = PublishedItemType.Element;

    public virtual bool IsDraft(string? culture = null)
    {
        return false;
    }

    public virtual bool IsPublished(string? culture = null)
    {
        return true;
    }
#endif
}
