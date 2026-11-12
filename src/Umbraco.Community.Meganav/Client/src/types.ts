import type { UmbLinkPickerLinkType } from "@umbraco-cms/backoffice/multi-url-picker";

export interface MeganavValueItem {
  title?: string | null;
  target?: string | null;
  type?: UmbLinkPickerLinkType | null;
  unique?: string | null;
  url?: string | null;
  children?: Array<MeganavValueItem> | null;
  name?: string | null;
  icon?: string | null;
}

export type MeganavValue = Array<MeganavValueItem>;

export interface MeganavItem extends Omit<MeganavValueItem, "children"> {
  id: string;
  children: Array<MeganavItem>;
}
