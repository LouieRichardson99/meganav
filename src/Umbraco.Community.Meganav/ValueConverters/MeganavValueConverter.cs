using Umbraco.Cms.Core.DeliveryApi;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.PropertyEditors.DeliveryApi;
using Umbraco.Cms.Core.PublishedCache;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Serialization;
using Umbraco.Cms.Core.Web;
using Umbraco.Community.Meganav.Models;
using Umbraco.Community.Meganav.Models.DeliveryApi;
using Umbraco.Community.Meganav.PropertyEditors;
using Umbraco.Community.Meganav.PublishedContent;
using Umbraco.Extensions;
using static Umbraco.Cms.Core.Constants;

namespace Umbraco.Community.Meganav.ValueConverters;

internal class MeganavValueConverter : PropertyValueConverterBase, IDeliveryApiPropertyValueConverter
{
    private readonly IPublishedUrlProvider _publishedUrlProvider;
    private readonly IApiContentNameProvider _apiContentNameProvider;
    private readonly IUmbracoContextFactory _umbracoContextFactory;
    private readonly IJsonSerializer _jsonSerializer;
    private readonly PublishedElementFactory _publishedElementFactory;
    private readonly IApiElementBuilder _apiElementBuilder;
    private readonly IPublishedContentTypeCache _publishedContentTypeCache;

    public MeganavValueConverter(IPublishedUrlProvider publishedUrlProvider, IApiContentNameProvider apiContentNameProvider, IUmbracoContextFactory umbracoContextFactory, IJsonSerializer jsonSerializer, PublishedElementFactory publishedElementFactory, IApiElementBuilder apiElementBuilder, IPublishedContentTypeCache publishedContentTypeCache)
    {
        _publishedUrlProvider = publishedUrlProvider;
        _apiContentNameProvider = apiContentNameProvider;
        _umbracoContextFactory = umbracoContextFactory;
        _jsonSerializer = jsonSerializer;
        _publishedElementFactory = publishedElementFactory;
        _apiElementBuilder = apiElementBuilder;
        _publishedContentTypeCache = publishedContentTypeCache;
    }

    public override bool IsConverter(IPublishedPropertyType propertyType)
    {
        return propertyType.EditorAlias.Equals(Constants.PropertyEditorAlias);
    }

    public override Type GetPropertyValueType(IPublishedPropertyType propertyType)
    {
        return typeof(IEnumerable<MeganavItem>);
    }

    public override PropertyCacheLevel GetPropertyCacheLevel(IPublishedPropertyType propertyType)
    {
        return PropertyCacheLevel.Elements;
    }

    public override object? ConvertIntermediateToObject(IPublishedElement owner, IPublishedPropertyType propertyType, PropertyCacheLevel referenceCacheLevel, object? inter, bool preview)
    {
        return ConvertItems(propertyType, inter, preview);
    }

    public PropertyCacheLevel GetDeliveryApiPropertyCacheLevel(IPublishedPropertyType propertyType)
    {
        return GetPropertyCacheLevel(propertyType);
    }

    public Type GetDeliveryApiPropertyValueType(IPublishedPropertyType propertyType)
    {
        return typeof(IEnumerable<MeganavApiItem>);
    }

    public object? ConvertIntermediateToDeliveryApiObject(IPublishedElement owner, IPublishedPropertyType propertyType, PropertyCacheLevel referenceCacheLevel, object? inter, bool preview, bool expanding)
    {
        return ConvertItems(propertyType, inter, preview).Select(ToApiItem).ToArray();
    }

    private IEnumerable<MeganavItem> ConvertItems(IPublishedPropertyType propertyType, object? inter, bool preview)
    {
        if ((inter is string value) == false)
        {
            return [];
        }

        var entities = _jsonSerializer.Deserialize<IEnumerable<MeganavEntity>>(value);

        if (entities == null)
        {
            return [];
        }

        var config = propertyType.DataType.ConfigurationAs<MeganavConfiguration>() ?? new MeganavConfiguration();

        using (var context = _umbracoContextFactory.EnsureUmbracoContext())
        {
            var items = BuildItems(context.UmbracoContext, config, entities, preview, null).ToArray();

            if (config.MaxItems.HasValue == true)
            {
                return items.Take(config.MaxItems.Value).ToArray();
            }

            return items;
        }
    }

    private MeganavApiItem ToApiItem(MeganavItem item)
    {
        return new MeganavApiItem
        {
            Title = item.Title,
            Url = item.Url,
            Target = item.Target,
            ItemType = item.ItemType,
            Settings = item.Settings != null ? _apiElementBuilder.Build(item.Settings) : null,
            Children = item.Children.Select(ToApiItem).ToArray(),
        };
    }

    private IEnumerable<MeganavItem> BuildItems(IUmbracoContext umbracoContext, MeganavConfiguration config, IEnumerable<MeganavEntity> entities, bool preview, MeganavItemType? parentType, int level = 0)
    {
        foreach (var entity in entities)
        {
            if (entity.Visible == false)
            {
                continue;
            }

            var itemType = entity.ItemTypeId != null
                ? config.ItemTypes.FirstOrDefault(x => x.Id == entity.ItemTypeId.Value)
                : config.ItemTypes.Count() == 1 ? config.ItemTypes.First() : null;

            if (itemType != null && IsAllowed(itemType, parentType, level) == false)
            {
                continue;
            }

            var item = new MeganavItem
            {
                Title = entity.Title,
                Url = entity.Url,
                Target = entity.Target,
                Level = level,
                ItemType = itemType?.Alias,
                Udi = entity.Udi,
            };

            if (itemType?.SettingsType != null && entity.Settings != null)
            {
                var contentType = _publishedContentTypeCache.Get(PublishedItemType.Element, itemType.SettingsType.Value);

                if (contentType?.IsElement == true)
                {
                    item.Settings = _publishedElementFactory.CreateElement(contentType, entity.Settings, preview);
                }
            }

            if (entity.Udi != null)
            {
                var culture = umbracoContext.PublishedRequest?.Culture;

                var content = entity.Udi.EntityType == UdiEntityType.Media
                    ? umbracoContext.Media?.GetById(preview, entity.Udi.Guid)
                    : umbracoContext.Content?.GetById(preview, entity.Udi.Guid);

                if (content == null)
                {
                    continue;
                }

                if (string.IsNullOrWhiteSpace(entity.Title) == true)
                {
                    item.Title = _apiContentNameProvider.GetName(content);
                }

                item.Url = content.Url(_publishedUrlProvider, culture);
            }

            if (entity.Children != null)
            {
                item.Children = BuildItems(umbracoContext, config, entity.Children, preview, itemType, level + 1).ToArray();
            }

            yield return item;
        }
    }

    private static bool IsAllowed(MeganavItemType itemType, MeganavItemType? parentType, int level)
    {
        if (level == 0)
        {
            return itemType.AllowAtRoot;
        }

        return parentType == null || parentType.AllowedTypes.Any() == false || parentType.AllowedTypes.Contains(itemType.Id);
    }
}
