import type { MeganavItem, MeganavItemType } from "../types.js";
import { UmbModalToken } from "@umbraco-cms/backoffice/modal";

export interface MeganavItemModalData {
  itemTypes: Array<MeganavItemType>;
  allowedTypes: Array<MeganavItemType>;
  name: string;
}

export const MEGANAV_ITEM_MODAL = new UmbModalToken<MeganavItemModalData, MeganavItem>("Meganav.Modal.Item", {
  modal: {
    type: "sidebar",
    size: "medium",
  },
});
