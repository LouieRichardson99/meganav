# Umbraco Meganav

<img src="docs/img/logo.png?raw=true" alt="Umbraco Meganav" width="250" align="right" />

[![NuGet release](https://img.shields.io/nuget/v/Umbraco.Community.Meganav.svg)](https://www.nuget.org/packages/Umbraco.Community.Meganav/)

_Looking for Meganav for **Umbraco 8**? Check the [v8/dev](https://github.com/callumbwhyte/meganav/tree/v8/dev) branch._

Meganav is a flexible, draggable link picker for constructing site navigation menus in Umbraco.

Click and drag an item to change its position within the navigation; drop it wherever you choose. In the backoffice, the design of Meganav closely follows the other pickers in Umbraco to ensure your editor's experience is as familiar as possible.

## Getting started

This package is supported on Umbraco v15.3 - v19.

### Installation

Meganav is available via [NuGet](https://www.nuget.org/packages/Umbraco.Community.Meganav/).

To install with the .NET CLI, run the following command:

    $ dotnet add package Umbraco.Community.Meganav

To install from within Visual Studio, use the NuGet Package Manager UI or run the following command:

    PM> Install-Package Umbraco.Community.Meganav

### Usage

Create a data type using the Meganav property editor. Item types let you give nav items their own icon, settings and rules about where they can go.

In your views, the property's value is an `IEnumerable<MeganavItem>`:

```cshtml
@using Umbraco.Community.Meganav.Extensions

@foreach (var item in Model.MainNavigation)
{
    <a href="@item.Url" target="@item.Target">@item.Title</a>
}
```

Each item also has its `Level`, `ItemType` alias, linked `Udi`, `Settings` and `Children`. `item.Content()` gets the linked page or media item. Hidden items and links to unpublished pages are left out.

The Delivery API returns the same tree.

### Custom item views

A custom view changes how the items of an item type look in the backoffice, much like a [Block List custom view](https://docs.umbraco.com/umbraco-cms/extend-your-project/tutorials/creating-custom-views-for-blocklist). Meganav still adds the move handle, the expand button and the actions, and clicking the view edits its link.

Register a `meganavItemView` extension, with `forItemTypeAlias` set to one or more item type aliases:

```json
{
  "type": "meganavItemView",
  "alias": "MyNav.ItemView.Column",
  "name": "My Nav Column View",
  "element": "/App_Plugins/MyNav/column-view.js",
  "forItemTypeAlias": "column"
}
```

The view is given the item as `item`, with its `settings`, `label` and `icon`. `MEGANAV_ITEM_CONTEXT` has the item's actions: `add()` (a child), `edit()`, `editLink()`, `toggleVisibility()` and `remove()`.

A view renders the item's children too. `<meganav-item-children>` renders them as Meganav does, so they can still be dragged, moved with the keyboard and added to. Set `direction="horizontal"` to lay them out side by side. A view can also render them its own way, or leave them out. Style them with the `container`, `item`, `row`, `handle`, `toggle` and `content` parts. To render an item without its actions, use `<meganav-item .item=${item} hide-actions>`.

For example, a column with a heading, its links and an Add button:

```js
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { html } from "@umbraco-cms/backoffice/external/lit";
import { MEGANAV_ITEM_CONTEXT } from "@umbraco-community/meganav";

export default class MyNavColumnViewElement extends UmbLitElement {
  static properties = {
    settings: { attribute: false },
    label: {},
  };

  #item;

  constructor() {
    super();

    this.consumeContext(MEGANAV_ITEM_CONTEXT, (context) => (this.#item = context));
  }

  render() {
    return html`
      <strong>${this.settings?.heading || this.label}</strong>

      <meganav-item-children></meganav-item-children>

      <uui-button look="placeholder" label="Add" @click=${() => this.#item?.add()}></uui-button>
    `;
  }
}

customElements.define("my-nav-column-view", MyNavColumnViewElement);
```

`@umbraco-community/meganav` is in the backoffice's import map, so views can import Meganav's API from it.

In your site's views, `item.ItemType` is the item type's alias, so each level can be rendered differently.

## Contribution guidelines

To raise a new bug, create an issue on the GitHub repository. To fix a bug or add new features, fork the repository and send a pull request with your changes. Feel free to add ideas to the repository's issues list if you would to discuss anything related to the library.

### Who do I talk to?

This project is maintained by [Callum Whyte](https://callumwhyte.com/) and contributors. If you have any questions about the project please get in touch on [Twitter](https://twitter.com/callumbwhyte), or by raising an issue on GitHub.

## Credits

The Meganav logo uses the [Dropdown](https://thenounproject.com/term/dropdown/1678847/) icon from the [Noun Project](https://thenounproject.com) by [Andrejs Kirma](https://thenounproject.com/andrejs/), licensed under [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/).

### A special #h5yr to our contributors

* [Marcin Zajkowski](https://github.com/mzajkowski)
* [Arnold Visser](https://github.com/ArnoldV)
* [Robin Neal](https://github.com/SudoCat)
* [Lee Kelleher](https://github.com/leekelleher)
* [Aaron Sadler](https://github.com/AaronSadlerUK)
* [Matt Wootton](https://github.com/mattwootton)
* [Richard Ockerby](https://github.com/Rockerby)

## License

Copyright &copy; 2026 [Callum Whyte](https://callumwhyte.com/), and other contributors

Licensed under the [MIT License](LICENSE.md).
