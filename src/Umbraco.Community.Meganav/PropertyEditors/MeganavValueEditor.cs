using Umbraco.Cms.Core;
using Umbraco.Cms.Core.IO;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.Editors;
using Umbraco.Cms.Core.Models.Entities;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Serialization;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Strings;
using Umbraco.Cms.Core.Web;
using Umbraco.Community.Meganav.Models;
using static Umbraco.Cms.Core.Constants;

namespace Umbraco.Community.Meganav.PropertyEditors;

internal class MeganavValueEditor : DataValueEditor
{
    private readonly IJsonSerializer _jsonSerializer;
    private readonly IEntityService _entityService;
    private readonly IPublishedUrlProvider _publishedUrlProvider;
    private readonly IUmbracoContextFactory _umbracoContextFactory;

    public MeganavValueEditor(IShortStringHelper shortStringHelper, IJsonSerializer jsonSerializer, IIOHelper ioHelper, DataEditorAttribute attribute, IEntityService entityService, IPublishedUrlProvider publishedUrlProvider, IUmbracoContextFactory umbracoContextFactory)
        : base(shortStringHelper, jsonSerializer, ioHelper, attribute)
    {
        _jsonSerializer = jsonSerializer;
        _entityService = entityService;
        _publishedUrlProvider = publishedUrlProvider;
        _umbracoContextFactory = umbracoContextFactory;
    }

    public override object? ToEditor(IProperty property, string? culture = null, string? segment = null)
    {
        var value = property.GetValue(culture, segment)?.ToString();

        if (string.IsNullOrWhiteSpace(value) == true)
        {
            return null;
        }

        var entities = _jsonSerializer.Deserialize<IEnumerable<MeganavEntity>>(value);

        if (entities == null)
        {
            return null;
        }

        var linked = GetLinkedEntities(entities);

        using (_umbracoContextFactory.EnsureUmbracoContext())
        {
            return entities.Select(x => ToEditorItem(x, linked, culture)).ToArray();
        }
    }

    public override object? FromEditor(ContentPropertyData editorValue, object? currentValue)
    {
        if (editorValue.Value is null)
        {
            return null;
        }

        var value = editorValue.Value as string ?? _jsonSerializer.Serialize(editorValue.Value);

        var items = _jsonSerializer.Deserialize<IEnumerable<MeganavEditorItem>>(value);

        if (items == null)
        {
            return null;
        }

        return _jsonSerializer.Serialize(items.Select(ToEntity));
    }

    private MeganavEditorItem ToEditorItem(MeganavEntity entity, Dictionary<Guid, IEntitySlim> linked, string? culture)
    {
        var item = new MeganavEditorItem
        {
            Title = entity.Title,
            Target = entity.Target,
            Type = entity.Udi?.EntityType ?? (entity.Url != null ? "external" : null),
            Unique = entity.Udi?.Guid,
            Url = entity.Url,
            Visible = entity.Visible,
            ItemTypeId = entity.ItemTypeId,
            Settings = entity.Settings,
            Children = entity.Children?.Select(x => ToEditorItem(x, linked, culture)).ToArray() ?? [],
        };

        if (entity.Udi != null)
        {
            AddLinkedDetails(item, linked.GetValueOrDefault(entity.Udi.Guid), culture);
        }

        return item;
    }

    // The concrete class, as Umbraco 18 moved CultureNames, Published and PublishedCultures from IDocumentEntitySlim to a base interface, but kept them on DocumentEntitySlim via a base class.
    private void AddLinkedDetails(MeganavEditorItem item, IEntitySlim? entity, string? culture)
    {
        if (entity is DocumentEntitySlim document)
        {
            var published = culture != null && document.PublishedCultures.Any()
                ? document.PublishedCultures.Contains(culture, StringComparer.OrdinalIgnoreCase)
                : document.Published;

            item.Name = culture != null && document.CultureNames.TryGetValue(culture, out var cultureName)
                ? cultureName
                : document.Name;

            item.Icon = document.ContentTypeIcon;

            item.Url = published ? GetUrl(_publishedUrlProvider.GetUrl(document.Key, UrlMode.Default, culture)) : null;

            item.State = document.Trashed ? "trashed" : published ? "published" : "unpublished";

            return;
        }

        if (entity is IMediaEntitySlim media)
        {
            item.Name = media.Name;

            item.Icon = media.ContentTypeIcon;

            item.Url = GetUrl(_publishedUrlProvider.GetMediaUrl(media.Key));

            item.State = media.Trashed ? "trashed" : "published";

            return;
        }

        item.State = "missing";
    }

    private static MeganavEntity ToEntity(MeganavEditorItem item)
    {
        var udi = item.Unique.HasValue && item.Type is UdiEntityType.Document or UdiEntityType.Media
            ? new GuidUdi(item.Type, item.Unique.Value)
            : null;

        return new MeganavEntity
        {
            Title = item.Title,
            Url = udi == null ? item.Url : null,
            Target = item.Target,
            Visible = item.Visible,
            Udi = udi,
            ItemTypeId = item.ItemTypeId,
            Settings = item.Settings,
            Children = item.Children?.Select(ToEntity) ?? [],
        };
    }

    private Dictionary<Guid, IEntitySlim> GetLinkedEntities(IEnumerable<MeganavEntity> entities)
    {
        var udis = Flatten(entities)
            .Select(x => x.Udi)
            .OfType<GuidUdi>()
            .ToArray();

        var documents = GetEntities(UmbracoObjectTypes.Document, udis, UdiEntityType.Document);

        var media = GetEntities(UmbracoObjectTypes.Media, udis, UdiEntityType.Media);

        return documents.Concat(media).ToDictionary(x => x.Key);
    }

    private IEnumerable<IEntitySlim> GetEntities(UmbracoObjectTypes objectType, IEnumerable<GuidUdi> udis, string entityType)
    {
        var keys = udis
            .Where(x => x.EntityType == entityType)
            .Select(x => x.Guid)
            .Distinct()
            .ToArray();

        // GetAll returns every entity of the type when given no keys.
        if (keys.Length == 0)
        {
            return [];
        }

        return _entityService.GetAll(objectType, keys);
    }

    private static IEnumerable<MeganavEntity> Flatten(IEnumerable<MeganavEntity> entities)
    {
        return entities.SelectMany(x => Flatten(x.Children ?? []).Prepend(x));
    }

    private static string? GetUrl(string url)
    {
        return string.IsNullOrEmpty(url) || url == "#" ? null : url;
    }
}
