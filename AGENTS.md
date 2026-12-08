# Meganav

Umbraco.Community.Meganav: a nav link picker property editor for Umbraco 15.3 – 19. The package is a Razor Class Library (`src/Umbraco.Community.Meganav/`) with a Lit backoffice client, multi-targeting one .NET version per Umbraco .NET version (see Build).

## Structure

Paths below are relative to `src/Umbraco.Community.Meganav/`.

- `Client/` — Vite + TypeScript + Lit frontend.
  - `src/manifests.ts` — the bundle entry, exporting a `manifests` array (property editor UIs, modals, property actions and localization). Each manifest is typed with its package's `Manifest*` type.
  - `src/index.ts` — the public API for custom views (the contexts, `meganav-item`, `meganav-item-children` and the types, including `ManifestMeganavItemView`), built to `index.js` and added to the import map as `@umbraco-community/meganav`.
  - `src/configuration/` — the data type settings (declared in `manifests.ts`: `itemTypes`, `maxItems`, `maxDepth`, `hideTarget`): `meganav-item-types` (the `itemTypes` setting's UI) and the item type modal.
  - `src/editor/` — the content editing experience.
    - `property-editor.element.ts` maps its value and config into the editor context and renders the tree. Its public `expandAll`, `collapseAll` and `addItems` (what the property actions call, as they can't reach the editor's context) pass through to the context.
    - `editor.context.ts` — `MEGANAV_EDITOR_CONTEXT`, the manager (like the Block List's), provided by the property editor. It holds the items, item types, max items, `hideTarget` and read-only state, sets the value (dispatching `UmbChangeEvent` on the editor), and has the actions: `add` (type picker, link picker and settings modal), `addItems`, `editLink`, `edit`, `toggleVisibility`, `remove`, `expandAll` and `collapseAll`. It also has what an item needs to render itself (its type, name, icon and whether it's editable), so `meganav-item` only needs `.item`, and can be used anywhere inside the editor, including in a view.
    - `item.context.ts` — `MEGANAV_ITEM_CONTEXT`, provided by each `meganav-item` (like the Block List's entry context) with its item and its actions (`add` a child, `edit`, `editLink`, `toggleVisibility`, `remove`), which pass its id to the editor context.
    - `item.element.ts` (`meganav-item`) is one row (link, state tags and actions). `hide-actions` leaves its action bar out.
    - `item-children.element.ts` (`meganav-item-children`) renders the children of the item it's in (from `MEGANAV_ITEM_CONTEXT`) as a `ui-tree-level`, with its `direction` and parts passed through. `meganav-item` renders it below its ref node; a view renders it where it likes, or renders the children its own way, or leaves them out.
    - `item-view.extension.ts` — the `meganavItemView` extension type (custom item views, like the Block List's, matched on `forItemTypeAlias`). `item.element.ts` looks them up with an `UmbExtensionsElementInitializer` (not `umb-extension-slot`, which renders into its own shadow root, out of reach of the item's styles), renders the view in place of its ref node and adds its own actions over it. Clicks on the item's children, and on buttons in the view, aren't taken as clicks on the view.
    - `ref-node.element.ts` (`meganav-ref-node`) extends `uui-ref-node` with styles that put the tags straight after the name and URL and cut those short, so the tags and actions always fit. They override `uui-ref-node`'s internal ids, as it has no parts for them.
    - The item modal edits an item's type and its settings element properties, rendered with the backoffice's `umb-property-type-based-property`, used by tag name rather than imported, as its import path isn't the same across the supported versions.
    - `property-actions/` — Expand all, Collapse all and Populate from tree. They extend `UmbPropertyActionBase` and get the editor via `UMB_PROPERTY_CONTEXT.getEditor()`. Populate from tree fetches the document's children itself and hands the built items to `addItems`, which applies max items.
    - Items use the link picker's `type`/`unique`, and come from the server with the linked page's `name`, `icon`, resolved `url` and `state`. When a link changes, those are cleared until the next save, as the link picker only returns the picked page's name.
  - `src/ui-tree/` — a generic sortable, collapsible tree that knows nothing about Meganav (an eslint rule stops it importing from outside the folder). Its classes, events and custom element tags are `UiTree*`/`ui-tree*`. `ui-tree` takes `items`, `maxDepth`, a `renderItem` callback for each item (its row and a `ui-tree-level` for its children), a `getItemLabel` callback for its labels and announcements, a `canDrop` callback for extra drop rules and a `canInsert` callback, owns the collapsed state, and dispatches `UiTreeChangeEvent` with the whole value after a drag or move. Its slot is lined up with the rows' content (Meganav's Add button). Its own text uses the `uiTree_*` localization keys.
    - `tree.context.ts` — `UI_TREE_CONTEXT`, which `ui-tree` provides with its state and callbacks, and which every `ui-tree-level` consumes and registers with. So a level only needs its `parent`, and works anywhere inside the tree. Levels don't render their items' children: each item renders a level for its own children in its content (`renderItem`), wherever it likes, or doesn't. A level with a parent is `nested`, and a vertical one is pulled back so it's indented one column from its item. The context tracks which items have a child level, as only those get an expand toggle. Dragging over the middle half of an item with its children side by side (a horizontal child level) goes into that list rather than placing beside the item. An empty level takes an item dragged over it, as the sorter has no items in it to find, and an empty horizontal one keeps a min height for that. Without a `renderItem`, `ui-tree` renders each item's label with a level for its children. Finding a level (focus after a move, nesting while dragging) goes through the registered levels rather than the DOM.
    - `ui-tree-level` options: `direction="horizontal"` (items side by side, placed left or right when dragging, with left/right and up/down swapped when moving with the keyboard, and no handle space or toggle, as the items have no room for them). Its parts (`container`, `item`, `row`, `handle`, `toggle`, `content`) can be styled from outside.
    - Moving: each row has a move handle (only shown when focused, which it reports with `UiTreeHandleFocusEvent`, as the tree doesn't get focus events from inside its levels). While a handle has focus, a legend of the keys floats above its row (above the top picked up item while moving). Activating it picks the item up (`UiTreeGrabEvent`): the arrow keys move it (up/down among its siblings and out of its parent at the ends, right under the item above, left out to after its parent) with the same rules as dragging, with left/right and up/down swapped in a horizontal level, shift with up/down picks up the siblings next to it too, space or enter drops it, escape restores the tree and moving focus away drops it. Each step is announced in a live region, and focus is given back to the handle after a move re-renders its row.
  - `src/utils/` — `item-types.ts` (item type rules) and `items.ts` (item ids, visibility, uniques and building an item from a document tree item).
  - `src/types.ts`, `src/lang/` — value types, localization. Manifest labels use `#key` and descriptions `{#key}` (UFM), so they come from the dictionary too.
  - `public/umbraco-package.json` — the manifest Umbraco discovers at startup. It declares a single `bundle` extension pointing at `/App_Plugins/Meganav/meganav.js`, and the `@umbraco-community/meganav` import map entry for `index.js`. Umbraco's bundle loader registers any exported array, so `manifests.ts` exports `manifests` and never calls `umbExtensionsRegistry.registerMany()` itself.
- `wwwroot/` — generated by the client build. Never hand-author anything here.
- C# (namespace `Umbraco.Community.Meganav`):
  - `Constants` — `Constants.PropertyEditorAlias` (`Umbraco.Community.Meganav`).
  - `PropertyEditors/` — `MeganavPropertyEditor`, `MeganavConfigurationEditor` (with the `MeganavConfiguration` model, which only has the server-side settings `itemTypes` and `maxItems`; `maxDepth` and `hideTarget` are client-only and not enforced on the server) and `MeganavValueEditor`. `ToEditor` turns each stored UDI into `type`/`unique` and adds the linked page's name, icon, URL and `published`/`unpublished`/`trashed`/`missing` state in the property's culture (`Models/MeganavEditorItem`). `FromEditor` turns them back into UDIs and saves only the stored shape: no URL for content/media links and nothing the editor added (ids, names, icons, states).
  - `ValueReferences/MeganavValueReferenceFactory` — references to linked documents and media.
  - `ValueConverters/MeganavValueConverter` — `IEnumerable<MeganavItem>` for views and `IEnumerable<MeganavApiItem>` for the Delivery API. Leaves out hidden items, unpublished/trashed/missing pages and items the item type rules no longer allow, and caps the top level at max items.
  - `Extensions/MeganavItemExtensions` (namespace `Umbraco.Community.Meganav.Extensions`) — `item.Content()`, looked up from the cache when asked for rather than held in the converted value.
  - `PublishedContent/` — `PublishedElementFactory` builds an item's settings as the settings element type's model, each value converted by its own property editor.
  - `Models/` — `MeganavEntity` (stored shape), `MeganavEditorItem` (what the editor gets), `MeganavItem` (published, with the item type's alias and the linked `Udi`), `MeganavItemType` (configuration), `DeliveryApi/MeganavApiItem`.

## Stored value

The editor gives items an `id` for the tree, but it isn't stored.

```json
[
  {
    "title": "{optional-title}",
    "target": "{optional-target}",
    "udi": "{optional-udi}",
    "url": "{optional-url}",
    "visible": false,
    "itemTypeId": "{optional-item-type-id}",
    "settings": {
      "{settings-property-alias}": "{property editor value}"
    },
    "children": [...]
  }
]
```

A missing `visible` means visible. An empty `title` falls back to the linked page's name. `url` is only kept for external links; content and media URLs are resolved from the `udi`. `settings` holds the raw property editor values of the item type's settings element type, keyed by property alias.

Settings values are stored as their property editors' editor values and aren't passed through those editors' `FromEditor`/`ToEditor`, so editors that store something different from what they edit (e.g. the media picker's temporary files) aren't supported in settings, and their references aren't tracked.

## Conventions

### C#

- Compare booleans in `if` conditions explicitly (`== true`, `== false`, `!= true`) rather than using `!`. The exception is a condition combining several checks, e.g. `if (something || !somethingElse)`.
- Use `using static Umbraco.Cms.Core.Constants;` and write `UdiEntityType.Media`, rather than aliasing Umbraco's `Constants`.
- Write extension methods as C# 14 `extension` blocks (`LangVersion` is 14), in the `Umbraco.Community.Meganav.Extensions` namespace.
- Don't call `.ToList()` unless the collection is added to. Properties are `IEnumerable`; use `.ToArray()` only where a lazy sequence has to be materialised (e.g. inside an `EnsureUmbracoContext()` block, or a value that's cached or enumerated more than once).

### Client

- Always import backoffice APIs and Lit from `@umbraco-cms/backoffice/*` subpaths, never a bare `lit` import. The backoffice serves these via an import map at runtime; `vite.config.ts` marks `@umbraco` as external so they aren't bundled (duplicates break custom element registration).
- Extend `UmbLitElement` instead of plain `LitElement` where the element needs backoffice context (localization, modals, notifications, etc.), which is effectively always.
- Keep `devDependencies.@umbraco-cms/backoffice` pinned to 15.3.0. Only use APIs that exist from 15.3 onwards; feature-detect anything newer. The same bundle runs on every supported version.
- Use Umbraco's built-in UI where it exists: `UMB_LINK_PICKER_MODAL` for link picking, `uui-button-inline-create` for inserting between items, `UmbSorterController` for drag and drop.
- Use double quotes, including in config files.

## Build

- `npm run build` (in `Client/`) — type-checks (`tsc`), bundles `src/manifests.ts` and `src/index.ts` into `../wwwroot/App_Plugins/Meganav/` (sharing chunks, so the elements are defined once), then emits `.d.ts` files to `Client/types/` (`build:types`, git-ignored). `npm run watch` type-checks once, then rebuilds with Vite on changes (type errors aren't re-checked).
- `npm run typecheck`, `npm run lint` and `npm run format` (Prettier, `printWidth` 120). Run lint and format after client changes.
- `dotnet build` on `Umbraco.Community.Meganav.csproj` runs `npm i` and `npm run build` via the `RestoreClient`/`BuildClient` MSBuild targets, which declare Inputs/Outputs. `BuildClient` only watches `Client/src` and `Client/public`, so a change to only `vite.config.ts`, `tsconfig.json` or `package.json` needs a clean build. `StaticWebAssetBasePath` is `/`, so the on-disk path under `wwwroot/` is the served path. The target frameworks build one at a time (`BuildInParallel` is off) so the client is only built once.
- Requires Node `^20.19` or `>= 22.12` (per `vite` 7).
- The solution is `src/Umbraco.Community.Meganav.slnx`. There are no tests.
- The root `README.md` is packed as the NuGet package's readme, so editing it changes the NuGet page.
- The NuGet version comes from `BUILD_BUILDNUMBER` (`build/build-pipeline.yaml`). The client version is hard-coded in `Client/package.json` and `Client/public/umbraco-package.json`.

## Supporting several Umbraco versions

- Targets `net9.0` (Umbraco 15.3 – 16), `net10.0` (17 – 18) and `net11.0` (19 – 20), each compiled against the lowest Umbraco version in its range, in one NuGet package. Code that differs uses the SDK's symbols (`#if NET10_0_OR_GREATER` for 17+, `NET11_0_OR_GREATER` for 19+).
- One DLL runs on several Umbraco majors, so it can only use APIs whose compiled signature is the same in all of them. Compiling isn't enough: an API that moved to another type (e.g. from `IPublishedContent` to `IPublishedElement`) still compiles but throws `MissingMethodException` on the other major. Current workarounds:
  - `MeganavValueConverter` gets page names from `IApiContentNameProvider`, as 18 changed the `Name()` extension.
  - `MeganavValueEditor` reads `CultureNames`, `Published` and `PublishedCultures` from the `DocumentEntitySlim` class, as 18 moved them from `IDocumentEntitySlim` to a base interface.
  - `PublishedElement` declares the members 18 added to `IPublishedElement` as `virtual`, so the `net10.0` build still implements the interface on 18.
- Other known breaks: `IPublishedCache.GetById(Udi)` (removed in 17; use `GetById(bool, Guid)`), `GetContentType` (removed in 16; use `IPublishedContentTypeCache` from 15).
