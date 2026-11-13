import type { MeganavItem, MeganavValue } from "../types.js";
import { UmbId } from "@umbraco-cms/backoffice/id";
import type { UmbDocumentTreeItemModel } from "@umbraco-cms/backoffice/document";

export function setVisible(item: MeganavItem, visible: boolean): MeganavItem {
  return {
    ...item,
    visible,
    children: item.children.map((child) => setVisible(child, visible)),
  };
}

export function withIds(items: MeganavValue | null | undefined, existing: Array<MeganavItem>): Array<MeganavItem> {
  if (!Array.isArray(items)) return [];

  return items.map((item, index) => {
    const current = existing[index];

    return {
      ...item,
      id: (item as Partial<MeganavItem>).id ?? current?.id ?? UmbId.new(),
      settings: item.settings ?? {},
      children: withIds(item.children, current?.children ?? []),
    };
  });
}

export function getUniques(items: MeganavValue): Array<string> {
  return items.flatMap((item) => [...(item.unique ? [item.unique] : []), ...getUniques(item.children ?? [])]);
}

export function createDocumentItem(document: UmbDocumentTreeItemModel, culture?: string | null): MeganavItem {
  return {
    id: UmbId.new(),
    type: "document",
    unique: document.unique,
    name: (document.variants.find((variant) => variant.culture === culture) ?? document.variants[0])?.name,
    icon: document.documentType.icon,
    settings: {},
    children: [],
  };
}
