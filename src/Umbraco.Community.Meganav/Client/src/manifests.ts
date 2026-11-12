import type { ManifestLocalization } from "@umbraco-cms/backoffice/localization";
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
  },
};

const localizations: Array<ManifestLocalization> = [
  {
    type: "localization",
    alias: "Meganav.Localization.En",
    name: "Meganav English",
    meta: { culture: "en" },
    js: () => import("./lang/en.js"),
  },
];

export const manifests: Array<UmbExtensionManifest> = [propertyEditorUi, ...localizations];
