import { getChildren, getDepth, getLevel, type AnyTreeItem, type TreeItem } from "./tree.js";
import type { UiTreeLevelElement } from "./tree-level.element.js";
import { UmbContextBase } from "@umbraco-cms/backoffice/class-api";
import { UmbContextToken } from "@umbraco-cms/backoffice/context-api";
import type { UmbControllerHost } from "@umbraco-cms/backoffice/controller-api";
import { UmbBasicState } from "@umbraco-cms/backoffice/observable-api";

export interface UiTreeState<T> {
  items: Array<T>;
  maxDepth?: number;
  collapsedIds: ReadonlySet<string>;
  selectedIds: ReadonlySet<string>;
  grabbedId?: string;
  legendId?: string;
  getItemLabel?: (item: T) => string;
  canDrop?: (item: T, parent: T | null) => boolean;
  canInsert?: (parent: T | null) => boolean;
  readonly: boolean;
}

// Shared by every level of a tree, so a level works anywhere inside it.
export class UiTreeContext extends UmbContextBase<UiTreeContext> {
  #state = new UmbBasicState<UiTreeState<AnyTreeItem> | undefined>(undefined);

  readonly state = this.#state.asObservable();

  #levels = new Set<UiTreeLevelElement>();

  constructor(host: UmbControllerHost) {
    super(host, UI_TREE_CONTEXT);
  }

  register(level: UiTreeLevelElement) {
    this.#levels.add(level);
  }

  unregister(level: UiTreeLevelElement) {
    this.#levels.delete(level);
  }

  getState() {
    return this.#state.getValue();
  }

  setState<T extends TreeItem<T>>(state: UiTreeState<T>) {
    this.#state.setValue(state as unknown as UiTreeState<AnyTreeItem>);
  }

  getChildren(parentId: string | null): Array<AnyTreeItem> {
    return getChildren(this.getState()?.items ?? [], parentId);
  }

  canDrop(item: AnyTreeItem, parent: AnyTreeItem | null) {
    const state = this.getState();

    if (!state) return false;

    if (state.canDrop && !state.canDrop(item, parent)) return false;

    return !state.maxDepth || (parent ? getLevel(state.items, parent.id) : 0) + getDepth(item) <= state.maxDepth;
  }

  getLevelOf(id: string) {
    return [...this.#levels].find((level) => level.items.some((item) => item.id === id));
  }

  // The levels an item's children are split into, in the order they're shown.
  getLevels(parentId: string | null) {
    return [...this.#levels]
      .filter((level) => level.isConnected && level.parentId === parentId)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  }

  // Items in a horizontal level have no toggle, so they're never collapsed.
  isCollapsed(id: string) {
    return !!this.getState()?.collapsedIds.has(id) && this.getLevelOf(id)?.direction !== "horizontal";
  }

  // A moved item's node can be a new one, in a level that hasn't rendered yet, and the level it left can still show it
  // until it renders, so it's looked for again on each frame until focus stays on it.
  async focusHandle(id: string): Promise<boolean> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const level = this.getLevelOf(id);

      if (level) {
        await level.updateComplete;
        await level.focusHandle(id);
      }

      await new Promise((resolve) => requestAnimationFrame(resolve));

      if (this.getLevelOf(id)?.hasFocus(id)) return true;
    }

    return false;
  }
}

export const UI_TREE_CONTEXT = new UmbContextToken<UiTreeContext>("UiTreeContext");
