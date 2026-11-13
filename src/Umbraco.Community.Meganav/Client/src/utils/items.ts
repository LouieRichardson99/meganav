import type { MeganavItem, MeganavValue } from "../types.js";
import { UmbId } from "@umbraco-cms/backoffice/id";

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
