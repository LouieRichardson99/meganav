using Umbraco.Cms.Core.Web;
using Umbraco.Community.Meganav.Models;
using Umbraco.Community.Meganav.Extensions;
using Umbraco.Extensions;

namespace Umbraco.Community.Meganav.TestSite;

/// <summary>
/// <c>/meganav-debug</c> shows the Mega Nav page's value as views get it, for checking the value converter.
/// The Delivery API shows the headless version at <c>/umbraco/delivery/api/v2/content/item/2d4b267c-5bc3-402a-bb11-50576d23d0ab</c>.
/// </summary>
public static class MeganavDebugEndpoint
{
    private static readonly Guid MegaNavKey = new("2d4b267c-5bc3-402a-bb11-50576d23d0ab");

    public static void MapMeganavDebug(this WebApplication app)
    {
        app.MapGet("/meganav-debug", (IUmbracoContextFactory umbracoContextFactory) =>
        {
            using var contextReference = umbracoContextFactory.EnsureUmbracoContext();

            var content = contextReference.UmbracoContext.Content?.GetById(MegaNavKey);

            var items = content?.Value<IEnumerable<MeganavItem>>("mainNavigation") ?? [];

            return Results.Json(items.Select(Describe));
        });
    }

    private static object Describe(MeganavItem item)
    {
        return new
        {
            item.Title,
            item.Url,
            item.Target,
            item.Level,
            item.ItemType,
            Content = item.Content()?.Key,
            SettingsModel = item.Settings?.GetType().Name,
            Settings = item.Settings?.Properties.ToDictionary(x => x.Alias, x => x.GetValue()),
            Children = item.Children.Select(Describe),
        };
    }
}
