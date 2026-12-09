using System.Text.Json;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Notifications;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.Serialization;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Strings;
namespace Umbraco.Community.Meganav.TestSite;

using Constants = Umbraco.Cms.Core.Constants;

public class MeganavTestSeederComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
        => builder.AddNotificationAsyncHandler<UmbracoApplicationStartedNotification, MeganavTestSeeder>();
}

/// <summary>
/// Creates a Meganav data type (with item types and a settings element type), a document type using it and some
/// test content, if they don't already exist.
/// </summary>
public partial class MeganavTestSeeder(
    IRuntimeState runtimeState,
    IContentService contentService,
    IDataTypeService dataTypeService,
    IContentTypeService contentTypeService,
    PropertyEditorCollection propertyEditors,
    IConfigurationEditorJsonSerializer configurationEditorJsonSerializer,
    IShortStringHelper shortStringHelper,
    ILogger<MeganavTestSeeder> logger)
    : INotificationAsyncHandler<UmbracoApplicationStartedNotification>
{
    private const string DataTypeName = "Meganav";
    private const string DocumentTypeAlias = "meganavTestPage";
    private const string SettingsTypeAlias = "meganavNavItemSettings";
    private static readonly Guid SettingsTypeKey = new("6d1c3f0e-4f43-4b8e-9a3e-2f5c8b7a9d10");
    private static readonly Guid LinkItemTypeId = new("8d2b4c37-dc33-42b2-a543-1bac4614603b");
    private static readonly Guid ColumnItemTypeId = new("625d5192-e10c-4764-be19-eb2e8803e6c9");
    private static readonly Guid DropdownItemTypeId = new("41d71fbe-5b25-4629-9e70-51e2b7527f66");

    public async Task HandleAsync(UmbracoApplicationStartedNotification notification, CancellationToken cancellationToken)
    {
        if (runtimeState.Level != RuntimeLevel.Run)
        {
            return;
        }

        if (!propertyEditors.TryGet(Meganav.Constants.PropertyEditorAlias, out IDataEditor? editor))
        {
            logger.LogWarning("Property editor {Alias} not found, skipping Meganav seeding", Meganav.Constants.PropertyEditorAlias);
            return;
        }

        IDataType? dataType = await dataTypeService.GetAsync(DataTypeName);

        // Databases seeded before the package had a property editor used Umbraco.Plain.Json.
        if (dataType is not null && dataType.EditorAlias != editor.Alias)
        {
            dataType.Editor = editor;

            await dataTypeService.UpdateAsync(dataType, Constants.Security.SuperUserKey);
        }

        if (dataType is null)
        {
            dataType = new DataType(editor, configurationEditorJsonSerializer)
            {
                Name = DataTypeName,
                EditorUiAlias = "Meganav.PropertyEditorUi.Meganav",
                ConfigurationData = new Dictionary<string, object>
                {
                    ["maxDepth"] = 3,
                },
            };

            var result = await dataTypeService.CreateAsync(dataType, Constants.Security.SuperUserKey);
            if (!result.Success)
            {
                logger.LogWarning("Failed to create Meganav data type: {Status}", result.Status);
                return;
            }

            dataType = result.Result;
        }

        await EnsureItemTypesAsync(dataType);

        if (contentTypeService.Get(DocumentTypeAlias) is null && !await CreateDocumentTypeAsync(dataType))
        {
            return;
        }

        await EnsureContentAsync();
    }

    private async Task<bool> CreateDocumentTypeAsync(IDataType dataType)
    {
        var contentType = new ContentType(shortStringHelper, Constants.System.Root)
        {
            Alias = DocumentTypeAlias,
            Name = "Meganav Test Page",
            Icon = "icon-sitemap",
            AllowedAsRoot = true,
        };

        contentType.AddPropertyType(
            new PropertyType(shortStringHelper, dataType, "mainNavigation") { Name = "Main Navigation" },
            "navigation",
            "Navigation");

        var createResult = await contentTypeService.CreateAsync(contentType, Constants.Security.SuperUserKey);
        if (!createResult.Success)
        {
            logger.LogWarning("Failed to create {Alias} document type: {Status}", DocumentTypeAlias, createResult.Result);

            return false;
        }

        logger.LogInformation("Created Meganav data type and {Alias} document type", DocumentTypeAlias);

        return true;
    }

    private async Task EnsureItemTypesAsync(IDataType dataType)
    {
        if (contentTypeService.Get(SettingsTypeAlias) is null)
        {
            var textstring = await dataTypeService.GetAsync(Constants.DataTypes.Guids.TextstringGuid);

            var toggle = await dataTypeService.GetAsync(Constants.DataTypes.Guids.CheckboxGuid);

            if (textstring is null || toggle is null)
            {
                logger.LogWarning("Default data types not found, skipping the Meganav settings element type");
                return;
            }

            var settingsType = new ContentType(shortStringHelper, Constants.System.Root)
            {
                Key = SettingsTypeKey,
                Alias = SettingsTypeAlias,
                Name = "Meganav Nav Item Settings",
                Icon = "icon-settings",
                IsElement = true,
            };

            settingsType.AddPropertyType(
                new PropertyType(shortStringHelper, textstring, "cssClass") { Name = "CSS Class" },
                "content",
                "Content");

            // Left out of a group, to check ungrouped properties are shown.
            settingsType.AddPropertyType(new PropertyType(shortStringHelper, toggle, "highlight") { Name = "Highlight" });

            var result = await contentTypeService.CreateAsync(settingsType, Constants.Security.SuperUserKey);

            if (!result.Success)
            {
                logger.LogWarning("Failed to create {Alias} element type: {Status}", SettingsTypeAlias, result.Result);
                return;
            }
        }

        if (dataType.ConfigurationData.TryGetValue("itemTypes", out var existing))
        {
            // Databases seeded before dropdowns were added get the dropdown item type added to theirs.
            var existingItemTypes = JsonSerializer.Deserialize<List<Dictionary<string, object?>>>(JsonSerializer.Serialize(existing)) ?? [];

            if (existingItemTypes.Any(x => x.TryGetValue("id", out var id) && id?.ToString() == DropdownItemTypeId.ToString()))
            {
                return;
            }

            existingItemTypes.Add(CreateDropdownItemType());

            await UpdateItemTypesAsync(dataType, existingItemTypes);

            return;
        }

        await UpdateItemTypesAsync(dataType, new[]
        {
            new Dictionary<string, object?>
            {
                ["id"] = ColumnItemTypeId,
                ["name"] = "Mega Column",
                ["alias"] = "megaColumn",
                ["icon"] = "icon-columns-3 color-light-blue",
                ["settingsType"] = SettingsTypeKey,
                ["allowAtRoot"] = true,
                ["allowedTypes"] = new[] { LinkItemTypeId },
            },
            CreateDropdownItemType(),
            new Dictionary<string, object?>
            {
                ["id"] = LinkItemTypeId,
                ["name"] = "Link",
                ["alias"] = "link",
                ["allowAtRoot"] = true,
                ["allowedTypes"] = new[] { ColumnItemTypeId },
            },
        });
    }

    private static Dictionary<string, object?> CreateDropdownItemType()
    {
        return new Dictionary<string, object?>
        {
            ["id"] = DropdownItemTypeId,
            ["name"] = "Dropdown",
            ["alias"] = "dropdown",
            ["allowAtRoot"] = true,
            ["allowedTypes"] = new[] { ColumnItemTypeId },
        };
    }

    private async Task UpdateItemTypesAsync(IDataType dataType, object itemTypes)
    {
        dataType.ConfigurationData = new Dictionary<string, object>(dataType.ConfigurationData)
        {
            ["itemTypes"] = itemTypes,
        };

        var updateResult = await dataTypeService.UpdateAsync(dataType, Constants.Security.SuperUserKey);

        if (!updateResult.Success)
        {
            logger.LogWarning("Failed to add item types to the Meganav data type: {Status}", updateResult.Status);
        }
    }
}
