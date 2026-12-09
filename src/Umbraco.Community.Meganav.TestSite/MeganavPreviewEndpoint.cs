using System.Text;
using System.Text.Encodings.Web;
using Umbraco.Cms.Core.Web;
using Umbraco.Community.Meganav.Models;
using Umbraco.Community.Meganav.Extensions;
using Umbraco.Extensions;

namespace Umbraco.Community.Meganav.TestSite;

/// <summary>
/// <c>/meganav-preview</c> renders the Mega Nav page's value as a dropdown menu, the way a site's view would.
/// </summary>
public static class MeganavPreviewEndpoint
{
    private static readonly Guid MegaNavKey = new("2d4b267c-5bc3-402a-bb11-50576d23d0ab");

    private static readonly HtmlEncoder Encoder = HtmlEncoder.Default;

    public static void MapMeganavPreview(this WebApplication app)
    {
        app.MapGet("/meganav-preview", (IUmbracoContextFactory umbracoContextFactory) =>
        {
            using var contextReference = umbracoContextFactory.EnsureUmbracoContext();

            var content = contextReference.UmbracoContext.Content?.GetById(MegaNavKey);

            var items = content?.Value<IEnumerable<MeganavItem>>("mainNavigation") ?? [];

            var html = new StringBuilder();

            html.Append(Head);
            html.Append("<nav><ul class=\"menu\">");

            foreach (var item in items)
            {
                RenderItem(html, item);
            }

            html.Append("</ul></nav>");
            html.Append("<p>Hover an item to open its children. Hidden items, unpublished, trashed or missing pages and disallowed item types are left out. ");
            html.Append("Edit the <em>Mega Nav</em> page in the backoffice, save and publish, then refresh. ");
            html.Append("The raw value is at <a href=\"/meganav-debug\">/meganav-debug</a>.</p>");
            html.Append("</body></html>");

            return Results.Content(html.ToString(), "text/html");
        });
    }

    private static void RenderItem(StringBuilder html, MeganavItem item)
    {
        var children = item.Children.ToList();
        var cssClass = item.Settings?.Value<string>("cssClass");
        var highlight = item.Settings?.Value<bool>("highlight") == true;
        var title = item.Title ?? item.Content()?.Name ?? item.Url ?? "(untitled)";

        html.Append($"<li class=\"level-{item.Level}{(highlight ? " highlight" : "")} {Encoder.Encode(cssClass ?? "")}\">");

        html.Append(item.Url is null
            ? $"<span>{Encoder.Encode(title)}</span>"
            : $"<a href=\"{Encoder.Encode(item.Url)}\"{(item.Target is null ? "" : $" target=\"{Encoder.Encode(item.Target)}\"")}>{Encoder.Encode(title)}</a>");

        if (item.ItemType is not null)
        {
            html.Append($"<small>{Encoder.Encode(item.ItemType)}</small>");
        }

        if (children.Count > 0)
        {
            html.Append("<ul>");

            foreach (var child in children)
            {
                RenderItem(html, child);
            }

            html.Append("</ul>");
        }

        html.Append("</li>");
    }

    private const string Head = """
        <!doctype html>
        <html lang="en">
        <head>
          <meta charset="utf-8">
          <title>Meganav preview</title>
          <style>
            body { font-family: system-ui, sans-serif; margin: 0; color: #1b264f; }
            p { margin: 2rem; max-width: 50rem; line-height: 1.5; }
            nav { background: #1b264f; }
            ul { list-style: none; margin: 0; padding: 0; }
            .menu { display: flex; gap: .25rem; padding: 0 1rem; }
            li { position: relative; }
            a, span { display: block; padding: .75rem 1rem; color: inherit; text-decoration: none; white-space: nowrap; }
            .menu > li > a, .menu > li > span { color: #fff; }
            li:hover > a, li:hover > span { background: rgba(127, 127, 127, .2); }
            small { position: absolute; top: .1rem; right: .3rem; font-size: .6rem; opacity: .6; pointer-events: none; }
            .menu > li > small { color: #fff; }
            li > ul { display: none; position: absolute; top: 100%; left: 0; min-width: 12rem; background: #fff; box-shadow: 0 4px 12px rgba(0, 0, 0, .15); z-index: 1; }
            li li > ul { top: 0; left: 100%; }
            li:hover > ul { display: block; }
            .highlight > a, .highlight > span { font-weight: 700; color: #f5c1bc; }
            li li.highlight > a, li li.highlight > span { color: #d42054; }
          </style>
        </head>
        <body>
        """;
}
