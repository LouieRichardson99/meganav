import type { ManifestLocalization } from "@umbraco-cms/backoffice/localization";
import type { ManifestModal } from "@umbraco-cms/backoffice/modal";
import type { ManifestPropertyActionDefaultKind } from "@umbraco-cms/backoffice/property-action";
import type { ManifestPropertyEditorUi } from "@umbraco-cms/backoffice/property-editor";

const propertyEditorUi: ManifestPropertyEditorUi = {
  type: "propertyEditorUi",
  alias: "Meganav.PropertyEditorUi.Meganav",
  name: "Meganav Property Editor UI",
  element: () => import("./editor/property-editor.element.js"),
  meta: {
    label: "Meganav",
    icon: "icon-sitemap",
    group: "pickers",
    propertyEditorSchemaAlias: "Umbraco.Community.Meganav",
    settings: {
      properties: [
        {
          alias: "itemTypes",
          label: "#meganav_itemTypes",
          description: "{#meganav_itemTypesDescription}",
          propertyEditorUiAlias: "Meganav.PropertyEditorUi.ItemTypes",
        },
        {
          alias: "maxItems",
          label: "#meganav_maxItems",
          description: "{#meganav_maxItemsDescription}",
          propertyEditorUiAlias: "Umb.PropertyEditorUi.Integer",
          config: [
            {
              alias: "min",
              value: 0,
            },
          ],
        },
        {
          alias: "maxDepth",
          label: "#meganav_maxDepth",
          description: "{#meganav_maxDepthDescription}",
          propertyEditorUiAlias: "Umb.PropertyEditorUi.Integer",
          config: [
            {
              alias: "min",
              value: 0,
            },
          ],
        },
        {
          alias: "hideTarget",
          label: "#meganav_hideTarget",
          description: "{#meganav_hideTargetDescription}",
          propertyEditorUiAlias: "Umb.PropertyEditorUi.Toggle",
        },
      ],
    },
  },
};

const propertyActions: Array<ManifestPropertyActionDefaultKind> = [
  {
    type: "propertyAction",
    kind: "default",
    alias: "Meganav.PropertyAction.ExpandAll",
    name: "Meganav Expand All Property Action",
    api: () => import("./editor/property-actions/expand-all.property-action.js"),
    forPropertyEditorUis: [propertyEditorUi.alias],
    meta: {
      label: "#meganav_expandAll",
      icon: "icon-arrow-down",
    },
  },
  {
    type: "propertyAction",
    kind: "default",
    alias: "Meganav.PropertyAction.CollapseAll",
    name: "Meganav Collapse All Property Action",
    api: () => import("./editor/property-actions/collapse-all.property-action.js"),
    forPropertyEditorUis: [propertyEditorUi.alias],
    meta: {
      label: "#meganav_collapseAll",
      icon: "icon-arrow-up",
    },
  },
  {
    type: "propertyAction",
    kind: "default",
    alias: "Meganav.PropertyAction.PopulateFromTree",
    name: "Meganav Populate From Tree Property Action",
    api: () => import("./editor/property-actions/populate-from-tree.property-action.js"),
    forPropertyEditorUis: [propertyEditorUi.alias],
    meta: {
      label: "#meganav_populateFromTree",
      icon: "icon-filter-arrows",
    },
    conditions: [
      {
        alias: "Umb.Condition.Property.Writable",
      },
      {
        alias: "Umb.Condition.WorkspaceAlias",
        match: "Umb.Workspace.Document",
      },
    ],
  },
];

// Only used by the `itemTypes` setting, so it has no schema and can't be picked for a data type.
const itemTypesPropertyEditorUi: ManifestPropertyEditorUi = {
  type: "propertyEditorUi",
  alias: "Meganav.PropertyEditorUi.ItemTypes",
  name: "Meganav Item Types Property Editor UI",
  element: () => import("./configuration/item-types.element.js"),
  meta: {
    label: "Meganav item types",
    icon: "icon-sitemap",
    group: "common",
  },
};

const modals: Array<ManifestModal> = [
  {
    type: "modal",
    alias: "Meganav.Modal.ItemType",
    name: "Meganav Item Type Modal",
    element: () => import("./configuration/item-type-modal.element.js"),
  },
  {
    type: "modal",
    alias: "Meganav.Modal.Item",
    name: "Meganav Item Modal",
    element: () => import("./editor/item-modal.element.js"),
  },
];

const localizations: Array<ManifestLocalization> = [
  {
    type: "localization",
    alias: "Meganav.Localization.En",
    name: "Meganav English",
    meta: { culture: "en" },
    js: () => import("./lang/en.js"),
  },
];

export const manifests: Array<UmbExtensionManifest> = [
  propertyEditorUi,
  itemTypesPropertyEditorUi,
  ...modals,
  ...propertyActions,
  ...localizations,
];
