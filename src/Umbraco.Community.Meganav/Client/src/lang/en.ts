import type { UmbLocalizationDictionary } from "@umbraco-cms/backoffice/localization-api";

export default {
  meganav: {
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
    untitled: "Untitled",
  },
  uiTree: {
    cancelled: "Move cancelled. Everything is back where it started.",
    cannotMove: "Can't move there.",
    collapse: (name: string) => `Collapse ${name}`,
    drop: "Drop",
    dropped: (name: string) => `Dropped ${name}.`,
    droppedMany: (count: number) => `Dropped ${count} items.`,
    expand: (name: string) => `Expand ${name}`,
    grabbed: (name: string) => `Picked up ${name}.`,
    insert: "Add item",
    level: "Level",
    move: (name: string) => `Move ${name}`,
    moved: (name: string, position: number, total: number, level: number) =>
      `${name} moved to position ${position} of ${total}, level ${level}.`,
    movedMany: (count: number, position: number, total: number, level: number) =>
      `${count} items moved to positions ${position} to ${position + count - 1} of ${total}, level ${level}.`,
    moveHint:
      "Use the up and down arrow keys to move, left and right to change level, shift with up and down to pick up the items next to it, space or enter to drop and escape to cancel.",
    moveHintHorizontal:
      "Use the left and right arrow keys to move, up and down to change level, shift with left and right to pick up the items next to it, space or enter to drop and escape to cancel.",
    selected: (count: number) => `${count} selected`,
  },
} satisfies UmbLocalizationDictionary;
