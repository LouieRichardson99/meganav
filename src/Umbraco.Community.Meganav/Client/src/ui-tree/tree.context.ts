import { findItem, getLevel, type AnyTreeItem, type TreeItem } from "./tree.js";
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
  renderItem?: (item: T) => unknown;
  getItemLabel?: (item: T) => string;
  canDrop?: (item: T, parent: T | null) => boolean;
  canInsert?: (parent: T | null) => boolean;
  readonly: boolean;
}

// Shared by every level of a tree, so a level works anywhere inside it, including inside an item's own view.
export class UiTreeContext extends UmbContextBase<UiTreeContext> {
  #state = new UmbBasicState<UiTreeState<AnyTreeItem> | undefined>(undefined);

  readonly state = this.#state.asObservable();

  readonly levels = new Set<UiTreeLevelElement>();

  // The items that render a level for their children, which are the only ones with something to expand.
  #childLevelIds = new UmbBasicState<ReadonlySet<string>>(new Set());

  readonly childLevelIds = this.#childLevelIds.asObservable();

  constructor(host: UmbControllerHost) {
    super(host, UI_TREE_CONTEXT);
  }

  register(level: UiTreeLevelElement) {
    this.levels.add(level);
    this.#updateChildLevelIds();
  }

  unregister(level: UiTreeLevelElement) {
    this.levels.delete(level);
    this.#updateChildLevelIds();
  }

  #updateChildLevelIds() {
    const ids = new Set([...this.levels].map((level) => level.parentId).filter((id) => id !== null));
    const current = this.#childLevelIds.getValue();

    if (ids.size === current.size && [...ids].every((id) => current.has(id))) return;

    this.#childLevelIds.setValue(ids);
  }

  hasChildLevel(id: string) {
    return this.#childLevelIds.getValue().has(id);
  }

  getState() {
    return this.#state.getValue();
  }

  setState<T extends TreeItem<T>>(state: UiTreeState<T>) {
    this.#state.setValue(state as unknown as UiTreeState<AnyTreeItem>);
  }

  getChildren(parentId: string | null): Array<AnyTreeItem> {
    const items = this.getState()?.items ?? [];

    return parentId === null ? items : (findItem(items, parentId)?.children ?? []);
  }

  getDepth(parentId: string | null) {
    return parentId === null ? 1 : getLevel(this.getState()?.items ?? [], parentId) + 1;
  }

  getLevelOf(id: string) {
    return [...this.levels].find((level) => level.items.some((item) => item.id === id));
  }

  // The level of an item's children, wherever the item renders it.
  getChildLevel(parentId: string) {
    return [...this.levels].find((level) => level.parentId === parentId);
  }

  // Items in a horizontal level have no toggle, so they're never collapsed.
  isCollapsed(id: string) {
    return !!this.getState()?.collapsedIds.has(id) && this.getLevelOf(id)?.direction !== "horizontal";
  }

  // An item's children are rendered by the item, after its own level, so their level is looked for again on each frame.
  async focusHandle(id: string): Promise<boolean> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const level = this.getLevelOf(id);

      if (level) {
        await level.updateComplete;

        if (level.focusHandle(id)) return true;
      }

      await new Promise((resolve) => requestAnimationFrame(resolve));
    }

    return false;
  }
}

export const UI_TREE_CONTEXT = new UmbContextToken<UiTreeContext>("UiTreeContext");
