using Umbraco.Cms.Core.Models.PublishedContent;

namespace Umbraco.Community.Meganav.PublishedContent;

internal class PublishedElementFactory
{
    private readonly IPublishedModelFactory _modelFactory;

    public PublishedElementFactory(IPublishedModelFactory modelFactory)
    {
        _modelFactory = modelFactory;
    }

    public IPublishedElement CreateElement(IPublishedContentType contentType, IDictionary<string, object?> values, bool isPreview = false)
    {
        var key = EnsureKey(values);

        var element = new PublishedElement(key, contentType);

        element.Properties = contentType.PropertyTypes
            .Select(x => new PublishedElementProperty(x, element, values.TryGetValue(x.Alias, out var value) ? value : null, isPreview))
            .ToArray();

        return _modelFactory.CreateModel(element);
    }

    private Guid EnsureKey(IDictionary<string, object?> values)
    {
        if (values.TryGetValue("key", out object? idValue) == true)
        {
            values.Remove("key");

            if (Guid.TryParse(idValue?.ToString(), out Guid id) == true)
            {
                return id;
            }
        }

        return Guid.NewGuid();
    }
}
