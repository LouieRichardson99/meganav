import type { ManifestLocalization } from "@umbraco-cms/backoffice/localization";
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

export const manifests: Array<UmbExtensionManifest> = [propertyEditorUi, ...propertyActions, ...localizations];
