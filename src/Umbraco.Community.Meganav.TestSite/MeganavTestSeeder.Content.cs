using System.Text.Json;
using System.Text.Json.Serialization;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Models;
namespace Umbraco.Community.Meganav.TestSite;

using Constants = Umbraco.Cms.Core.Constants;

/// <summary>
/// Test pages under a "Mega Nav" page, whose navigation covers every kind of item.
/// </summary>
public partial class MeganavTestSeeder
{
    private const string PageTypeAlias = "test";
    private static readonly Guid MegaNavKey = new("2d4b267c-5bc3-402a-bb11-50576d23d0ab");
    private static readonly Guid AboutUsKey = new("d5d11954-510f-42ff-a72f-cf8482175e05");
    private static readonly Guid OurTeamKey = new("48887670-041e-495f-a5ca-ceb0b98279aa");
    private static readonly Guid OurHistoryKey = new("b6395c2f-f97b-4c17-b1ab-35bda2e44a60");
    private static readonly Guid ServicesKey = new("9bc9c2eb-1d1d-48d6-bc1a-11b5810a45b6");
    private static readonly Guid WebDesignKey = new("f356daeb-1831-44b7-b30b-bffc3a63a34d");
    private static readonly Guid DevelopmentKey = new("fb6c1bd4-3a56-4c29-a7ce-443a8f1ee94c");
    private static readonly Guid HostingKey = new("5c66b734-0419-47d7-9aa0-b6b11ce26a3d");
    private static readonly Guid SupportPlansKey = new("90249066-9005-4263-b674-93fec1be26ed");
    private static readonly Guid BlogKey = new("abba2b9f-1f7b-41f7-8378-c24835cc9861");
    private static readonly Guid HelloWorldKey = new("68497b41-ce27-4662-84f7-9b67f8145c74");
    private static readonly Guid IntroducingMeganavKey = new("617f5e73-2201-4254-b349-1eddc2e48024");
    private static readonly Guid ContactKey = new("5c3c0c0b-844c-4eee-9f27-c9ef6725bc61");
    private static readonly Guid CareersKey = new("b117be7c-6634-41ad-a707-5aba031a194d");
    private static readonly Guid OldPageKey = new("97e898ba-184d-4fb1-8638-6144edd4c790");

    // Never created, to show a link to a deleted page.
    private static readonly Guid MissingPageKey = new("ec80bc39-0c8b-4ace-9eb6-b18a5845ceee");

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private async Task EnsureContentAsync()
    {
        var megaNav = contentService.GetById(MegaNavKey);

        if (megaNav is null)
        {
            if (!await EnsurePageTypeAsync())
            {
                return;
            }

            megaNav = CreatePages();
        }

        // Values seeded by earlier versions of this site had no dropdown.
        if (megaNav.GetValue<string>("mainNavigation")?.Contains(DropdownItemTypeId.ToString()) == true)
        {
            return;
        }

        megaNav.SetValue("mainNavigation", JsonSerializer.Serialize(CreateNavigation(), JsonOptions));

        contentService.Save(megaNav);

        contentService.Publish(megaNav, ["*"]);

        logger.LogInformation("Seeded the Mega Nav page's navigation");
    }

    private IContent CreatePages()
    {
        var megaNav = EnsurePage("Mega Nav", null, DocumentTypeAlias, MegaNavKey);

        var aboutUs = EnsurePage("About Us", megaNav, PageTypeAlias, AboutUsKey);

        EnsurePage("Our Team", aboutUs, PageTypeAlias, OurTeamKey);

        EnsurePage("Our History", aboutUs, PageTypeAlias, OurHistoryKey);

        var services = EnsurePage("Services", megaNav, PageTypeAlias, ServicesKey);

        EnsurePage("Web Design", services, PageTypeAlias, WebDesignKey);

        EnsurePage("Development", services, PageTypeAlias, DevelopmentKey);

        var hosting = EnsurePage("Hosting", services, PageTypeAlias, HostingKey);

        EnsurePage("Support Plans", hosting, PageTypeAlias, SupportPlansKey);

        var blog = EnsurePage("Blog", megaNav, PageTypeAlias, BlogKey);

        EnsurePage("Hello World", blog, PageTypeAlias, HelloWorldKey);

        EnsurePage("Introducing Meganav", blog, PageTypeAlias, IntroducingMeganavKey);

        EnsurePage("Contact", megaNav, PageTypeAlias, ContactKey);

        EnsurePage("Careers", megaNav, PageTypeAlias, CareersKey, publish: false);

        var oldPage = EnsurePage("Old Page", megaNav, PageTypeAlias, OldPageKey);

        contentService.MoveToRecycleBin(oldPage);

        logger.LogInformation("Created Meganav test pages");

        return megaNav;
    }

    private async Task<bool> EnsurePageTypeAsync()
    {
        var pageType = contentTypeService.Get(PageTypeAlias);
        var isNew = pageType is null;

        pageType ??= new ContentType(shortStringHelper, Constants.System.Root)
        {
            Alias = PageTypeAlias,
            Name = "Test",
            Icon = "icon-document",
        };

        if (isNew)
        {
            var createResult = await contentTypeService.CreateAsync(pageType, Constants.Security.SuperUserKey);

            if (!createResult.Success)
            {
                logger.LogWarning("Failed to create {Alias} document type: {Status}", PageTypeAlias, createResult.Result);

                return false;
            }
        }

        pageType.AllowedContentTypes = [new ContentTypeSort(pageType.Key, 0, PageTypeAlias)];

        await contentTypeService.UpdateAsync(pageType, Constants.Security.SuperUserKey);

        var testPageType = contentTypeService.Get(DocumentTypeAlias)!;

        testPageType.AllowedContentTypes = [new ContentTypeSort(pageType.Key, 0, PageTypeAlias)];

        await contentTypeService.UpdateAsync(testPageType, Constants.Security.SuperUserKey);

        return true;
    }

    private IContent EnsurePage(string name, IContent? parent, string alias, Guid key, bool publish = true)
    {
        var page = contentService.GetById(key);

        if (page is not null)
        {
            return page;
        }

        page = contentService.Create(name, parent?.Id ?? Constants.System.Root, alias);
        page.Key = key;

        contentService.Save(page);

        if (publish)
        {
            contentService.Publish(page, ["*"]);
        }

        return page;
    }

    private object[] CreateNavigation()
    {
        return
        [
            Item(LinkItemTypeId, page: MegaNavKey),
            Item(LinkItemTypeId, "About", AboutUsKey, children:
            [
                Item(ColumnItemTypeId, "Company", AboutUsKey, children:
                [
                    Item(LinkItemTypeId, page: OurTeamKey),
                    Item(LinkItemTypeId, page: OurHistoryKey),
                ]),
            ]),
            Item(DropdownItemTypeId, "What we do", ServicesKey, children:
            [
                Item(ColumnItemTypeId, "Build", ServicesKey, settings: new { cssClass = "col-build", highlight = true }, children:
                [
                    Item(LinkItemTypeId, page: WebDesignKey),
                    Item(LinkItemTypeId, page: DevelopmentKey),
                ]),
                Item(ColumnItemTypeId, "Run", HostingKey, settings: new { cssClass = "col-run" }, children:
                [
                    Item(LinkItemTypeId, page: HostingKey),
                    Item(LinkItemTypeId, page: SupportPlansKey),
                ]),
            ]),
            Item(LinkItemTypeId, page: BlogKey, children:
            [
                Item(ColumnItemTypeId, "Latest posts", BlogKey, children:
                [
                    Item(LinkItemTypeId, page: HelloWorldKey),
                    Item(LinkItemTypeId, page: IntroducingMeganavKey),
                ]),
            ]),
            Item(LinkItemTypeId, page: CareersKey),
            Item(LinkItemTypeId, "Old page", OldPageKey),
            Item(LinkItemTypeId, "Deleted page", MissingPageKey),
            Item(LinkItemTypeId, "Umbraco.com", url: "https://umbraco.com?ref=nav", target: "_blank"),
            Item(LinkItemTypeId, "Hidden item", url: "/hidden", visible: false),
            Item(null, "Untyped item", ContactKey),
            Item(LinkItemTypeId, "Get in touch", ContactKey),
        ];
    }

    private static object Item(
        Guid? itemTypeId,
        string? title = null,
        Guid? page = null,
        string? url = null,
        string? target = null,
        bool? visible = null,
        object? settings = null,
        object[]? children = null)
    {
        return new
        {
            itemTypeId,
            title,
            udi = page is null ? null : Udi.Create(Constants.UdiEntityType.Document, page.Value).ToString(),
            url,
            target,
            visible,
            settings = settings ?? new { },
            children = children ?? [],
        };
    }
}
