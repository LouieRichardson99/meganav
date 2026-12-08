import type { MeganavItem, MeganavItemType, MeganavLinkState } from "../types.js";
import type { ManifestElement } from "@umbraco-cms/backoffice/extension-api";

export interface MeganavItemViewProperties {
  manifest?: ManifestMeganavItemView;
  item?: MeganavItem;
  itemType?: MeganavItemType;
  settings?: Record<string, unknown>;
  label?: string;
  detail?: string;
  icon?: string;
  state?: MeganavLinkState;
  readonly?: boolean;
}

export interface MeganavItemViewElement extends MeganavItemViewProperties, HTMLElement {}

export interface ManifestMeganavItemView extends ManifestElement<MeganavItemViewElement> {
  type: "meganavItemView";
  forItemTypeAlias?: string | Array<string>;
}

export function isViewFor(manifest: ManifestMeganavItemView, alias: string | undefined) {
  if (!manifest.forItemTypeAlias) return true;

  if (!alias) return false;

  return ([] as Array<string>).concat(manifest.forItemTypeAlias).includes(alias);
}

declare global {
  interface UmbExtensionManifestMap {
    meganavItemView: ManifestMeganavItemView;
  }
}
