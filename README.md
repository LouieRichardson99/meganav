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

A custom view changes how the items of an item type look in the backoffice. Meganav still adds the move handle, the expand button and the actions, including one to edit its link. Clicking the view doesn't do anything by itself: to open the link picker, or anything else, on click, handle it in the view, e.g. with `MEGANAV_ITEM_CONTEXT`'s `editLink()`.

Register a `meganavItemView` extension, with `forItemTypeAlias` set to one or more item type aliases:

```json
{
  "type": "meganavItemView",
  "alias": "MyNav.ItemView.Dropdown",
  "name": "My Nav Dropdown View",
  "element": "/App_Plugins/MyNav/dropdown-view.js",
  "forItemTypeAlias": "dropdown"
}
```

`MEGANAV_ITEM_CONTEXT` has the item's actions: `add()` (a child), `edit()`, `editLink()`, `toggleVisibility()` and `remove()`.

A view renders the item's children itself, with `<meganav-tree>`: the same element Meganav renders the top level and every other item's children with, so they can still be dragged, moved with the keyboard and added to. Put it wherever they should go, or leave it out. Set `direction="horizontal"` to lay them out side by side, e.g. as the columns of a dropdown, so dragging and the arrow keys go left and right. Style the list with `meganav-tree::part(list)`, and its items with the `row`, `handle`, `toggle` and `content` parts.

To show only some of the children, or split them into several lists, pass them in `items`: `<meganav-tree .items=${columns}>`. Each list can still be sorted, and items dragged or moved with the keyboard between them, keeping the children the list leaves out where they were.

For example, a dropdown with a heading that edits its link, its columns side by side and an Add button. The view only renders its own content: Meganav renders the item around it.

```js
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { html } from "@umbraco-cms/backoffice/external/lit";
import { MEGANAV_ITEM_CONTEXT } from "meganav";

export default class MyNavDropdownViewElement extends UmbLitElement {
  static properties = {
    item: { attribute: false },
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
      <uui-button label=${this.settings?.heading || this.label} @click=${() => this.#item?.editLink()}></uui-button>

      <meganav-tree direction="horizontal"></meganav-tree>

      <uui-button look="placeholder" label="Add" @click=${() => this.#item?.add()}></uui-button>
    `;
  }
}

customElements.define("my-nav-dropdown-view", MyNavDropdownViewElement);
```

A view doesn't render `meganav-item` for itself or its children. To show an item somewhere else in a view, outside a `meganav-tree` (e.g. a preview of its first child), use `<meganav-item .item=${item} hide-actions>`, which leaves its actions out.

`meganav` is in the backoffice's import map, so views can import Meganav's API from it.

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
