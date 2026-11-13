import type { UmbLocalizationDictionary } from "@umbraco-cms/backoffice/localization-api";

export default {
  meganav: {
    addItem: "Add item",
    collapseAll: "Collapse all",
    expandAll: "Expand all",
    notFound: "Not found",
    removeItemHeadline: "Remove item",
    removeItemContent: (name: string) =>
      `Are you sure you want to remove ${name ? `"${name}"` : "this item"} and all of its children?`,
    toggleCollapse: "Toggle collapse",
    untitled: "Untitled",
  },
} satisfies UmbLocalizationDictionary;
