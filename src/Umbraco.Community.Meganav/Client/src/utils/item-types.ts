import type { MeganavItem, MeganavItemType } from "../types.js";

export function findItemType(
  itemTypes: Array<MeganavItemType>,
  item: MeganavItem | null | undefined,
): MeganavItemType | undefined {
  if (!item) return undefined;

  if (itemTypes.length === 1) return itemTypes[0];

  return itemTypes.find((itemType) => itemType.id === item.itemTypeId);
}

export function getAllowedTypes(itemTypes: Array<MeganavItemType>, parent: MeganavItem | null): Array<MeganavItemType> {
  if (!parent) return itemTypes.filter((itemType) => itemType.allowAtRoot);

  const allowed = findItemType(itemTypes, parent)?.allowedTypes ?? [];

  if (!allowed.length) return itemTypes;

  return itemTypes.filter((itemType) => allowed.includes(itemType.id));
}

export function isAllowedIn(itemTypes: Array<MeganavItemType>, item: MeganavItem, parent: MeganavItem | null): boolean {
  const itemType = findItemType(itemTypes, item);

  if (!itemType) return true;

  return getAllowedTypes(itemTypes, parent).some((allowed) => allowed.id === itemType.id);
}
