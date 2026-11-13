import type { UmbLocalizationDictionary } from "@umbraco-cms/backoffice/localization-api";

export default {
  meganav: {
    addItem: "Add item",
    collapseAll: "Collapse all",
    expandAll: "Expand all",
    hideTarget: "Hide target",
    hideTargetDescription: 'Hide the "open in new window" option in the link picker.',
    maxDepth: "Max depth",
    maxDepthDescription: "Maximum number of levels. Leave empty for unlimited.",
    maxItems: "Max items",
    maxItemsDescription: "Maximum number of top level items. Leave empty for unlimited.",
    notFound: "Not found",
    removeItemHeadline: "Remove item",
    removeItemContent: (name: string) =>
      `Are you sure you want to remove ${name ? `"${name}"` : "this item"} and all of its children?`,
    toggleCollapse: "Toggle collapse",
    untitled: "Untitled",
  },
} satisfies UmbLocalizationDictionary;
