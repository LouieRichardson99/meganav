using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;

namespace Umbraco.Community.Meganav.PublishedContent;

internal class PublishedElementProperty : PublishedPropertyBase
{
    private readonly object? _sourceValue;
    private readonly Lazy<object?> _interValue;
    private readonly Lazy<object?> _objectValue;
    private readonly Lazy<object?> _deliveryApiValue;

    public PublishedElementProperty(IPublishedPropertyType propertyType, IPublishedElement owner, object? value, bool isPreview) : base(propertyType, PropertyCacheLevel.None)
    {
        _sourceValue = value;
        _interValue = new Lazy<object?>(() => PropertyType.ConvertSourceToInter(owner, _sourceValue, isPreview));
        _objectValue = new Lazy<object?>(() => PropertyType.ConvertInterToObject(owner, ReferenceCacheLevel, _interValue.Value, isPreview));
        _deliveryApiValue = new Lazy<object?>(() => PropertyType.ConvertInterToDeliveryApiObject(owner, ReferenceCacheLevel, _interValue.Value, isPreview, false));
    }

    public override object? GetSourceValue(string? culture = null, string? segment = null)
    {
        return _sourceValue;
    }

    public override object? GetValue(string? culture = null, string? segment = null)
    {
        return _objectValue.Value;
    }

    public override object? GetDeliveryApiValue(bool expanding, string? culture = null, string? segment = null)
    {
        return _deliveryApiValue.Value;
    }

    public override bool HasValue(string? culture = null, string? segment = null)
    {
        return PropertyType.IsValue(_sourceValue, PropertyValueLevel.Source)
            ?? PropertyType.IsValue(_objectValue.Value, PropertyValueLevel.Object)
            ?? false;
    }
}
