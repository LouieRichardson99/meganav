import type { UmbLocalizationDictionary } from "@umbraco-cms/backoffice/localization-api";

export default {
  meganav: {
    addItem: "Add item",
    aliasTaken: "Another item type already uses this alias.",
    allowAllTypes: "Allow all types",
    allowedTypes: "Allowed child types",
    changeType: "Change type",
    chooseType: "Choose type",
    collapseAll: "Collapse all",
    expandAll: "Expand all",
    hideTarget: "Hide target",
    hideTargetDescription: 'Hide the "open in new window" option in the link picker.',
    itemType: "Item type",
    itemTypes: "Item types",
    itemTypesDescription: "Types of nav item, each with their own icon, settings and where they're allowed.",
    maxDepth: "Max depth",
    maxDepthDescription: "Maximum number of levels. Leave empty for unlimited.",
    maxItems: "Max items",
    maxItemsDescription: "Maximum number of top level items. Leave empty for unlimited.",
    notFound: "Not found",
    populateFromTree: "Populate from tree",
    removeItemHeadline: "Remove item",
    removeItemContent: (name: string) =>
      `Are you sure you want to remove ${name ? `"${name}"` : "this item"} and all of its children?`,
    removeItemTypeHeadline: "Remove item type",
    removeItemTypeContent: (name: string) =>
      `Are you sure you want to remove ${name ? `"${name}"` : "this item type"}? Items of this type will no longer have one.`,
    settingsType: "Settings type",
    settingsTypeDescription: "An element type whose properties are edited as each item's settings.",
    toggleCollapse: "Toggle collapse",
    untitled: "Untitled",
  },
} satisfies UmbLocalizationDictionary;
