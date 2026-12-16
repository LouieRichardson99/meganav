import {
  UiTreeChangeEvent,
  UiTreeGrabEvent,
  UiTreeHandleFocusEvent,
  UiTreeLevelChangeEvent,
  UiTreeToggleEvent,
} from "./events.js";
import {
  findItem,
  findParent,
  getChildren,
  getLevel,
  getParentIds,
  mergeChildren,
  moveItems,
  removeItem,
  setChildren,
  type AnyTreeItem,
  type TreeItem,
} from "./tree.js";
import { UiTreeContext } from "./tree.context.js";
import { css, customElement, html, property, state } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import "./tree-level.element.js";
import "./tree-node.element.js";

type MoveKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

// Where picked up items go: the index is in their new parent's children once they've been taken out of the tree.
interface MoveTarget {
  parentId: string | null;
  index: number;
}

const moveKeys: ReadonlyArray<string> = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

// In a horizontal level, left and right move along the siblings, and up and down change level.
const horizontalKeys: Record<MoveKey, MoveKey> = {
  ArrowLeft: "ArrowUp",
  ArrowRight: "ArrowDown",
  ArrowUp: "ArrowLeft",
  ArrowDown: "ArrowRight",
};

@customElement("ui-tree")
export class UiTreeElement<T extends TreeItem<T> = AnyTreeItem> extends UmbLitElement {
  readonly #context = new UiTreeContext(this);

  @property({ attribute: false })
  items: Array<T> = [];

  @property({ type: Number, attribute: false })
  maxDepth?: number;

  @property({ attribute: false })
  getItemLabel?: (item: T) => string;

  @property({ attribute: false })
  canDrop?: (item: T, parent: T | null) => boolean;

  @property({ attribute: false })
  canInsert?: (parent: T | null) => boolean;

  @property({ type: Boolean, reflect: true })
  readonly = false;

  @state()
  private _collapsedIds: ReadonlySet<string> = new Set();

  @state()
  private _selectedIds: ReadonlySet<string> = new Set();

  @state()
  private _grabbedId?: string;

  @state()
  private _announcement = "";

  @state()
  private _focusedId?: string;

  #grabbedFrom: Array<T> = [];

  // The other end of the range picked up with shift and the arrow keys.
  #extentId?: string;

  #moving = false;

  constructor() {
    super();

    this.addEventListener(UiTreeLevelChangeEvent.TYPE, (e) => {
      const { parentId, children } = e as UiTreeLevelChangeEvent<T>;

      e.stopPropagation();

      // An item new to the parent is taken out of where it was first, as the level it left may not have changed yet.
      const siblingIds = new Set(getChildren(this.items, parentId).map((item) => item.id));
      const items = children
        .filter((child) => !siblingIds.has(child.id))
        .reduce((items, child) => removeItem(items, child.id), this.items);

      // A sorter's model can hold stale copies of its items when an item moves between levels
      // (it hasn't re-rendered since the other level changed), so only take the order from it
      // and use the current version of each item from the tree, without the items taken out.
      const current = children.map((child) => findItem(items, child.id) ?? findItem(this.items, child.id) ?? child);

      this.items = setChildren(items, parentId, mergeChildren(getChildren(items, parentId), current));
      this.dispatchEvent(new UiTreeChangeEvent(this.items));
    });

    this.addEventListener(UiTreeToggleEvent.TYPE, (e) => {
      e.stopPropagation();

      this.toggle((e as UiTreeToggleEvent).id);
    });

    this.addEventListener(UiTreeGrabEvent.TYPE, (e) => {
      const { id } = e as UiTreeGrabEvent;

      e.stopPropagation();

      if (this._grabbedId === id) {
        this.#drop();
      } else {
        this.#grab(id);
      }
    });

    this.addEventListener("keydown", (e) => this.#onKeyDown(e));

    // The host doesn't get focusin and focusout when focus moves within the levels, so the handles report it.
    this.addEventListener(UiTreeHandleFocusEvent.TYPE, (e) => {
      e.stopPropagation();

      const { id, focused } = e as UiTreeHandleFocusEvent;

      this._focusedId = focused ? id : undefined;

      // Tabbing away drops the item where it is.
      if (!focused && this._grabbedId && !this.#moving) {
        this.#drop();
      }
    });
  }

  expandAll() {
    this._collapsedIds = new Set();
  }

  collapseAll() {
    this._collapsedIds = new Set(getParentIds(this.items));
  }

  toggle(id: string) {
    const next = new Set(this._collapsedIds);

    if (!next.delete(id)) {
      next.add(id);
    }

    this._collapsedIds = next;
  }

  // The items in the same level as the item, which can be only some of its siblings.
  #getList(id: string): Array<T> {
    const level = this.#context.getLevelOf(id);

    if (!level) return getChildren(this.items, findParent(this.items, id)?.id ?? null);

    return level.items.map((item) => findItem(this.items, item.id)).filter((item) => !!item);
  }

  // The picked up items in the order they're shown. They're always in the same level.
  #getSelection(): Array<T> {
    const [first] = this._selectedIds;

    if (!first) return [];

    return this.#getList(first).filter((item) => this._selectedIds.has(item.id));
  }

  #grab(id: string) {
    const item = findItem(this.items, id);

    if (!item || this.readonly) return;

    this._grabbedId = id;
    this.#grabbedFrom = this.items;
    this.#extentId = id;
    this._selectedIds = new Set([id]);

    const hint = this.#isHorizontal(id) ? "uiTree_moveHintHorizontal" : "uiTree_moveHint";

    this.#announce(`${this.localize.term("uiTree_grabbed", this.#getLabel(item))} ${this.localize.term(hint)}`);
  }

  #drop() {
    const count = this._selectedIds.size;
    const item = this._grabbedId ? findItem(this.items, this._grabbedId) : undefined;

    this.#release();

    if (!item) return;

    this.#announce(
      count > 1
        ? this.localize.term("uiTree_droppedMany", count)
        : this.localize.term("uiTree_dropped", this.#getLabel(item)),
    );
  }

  async #cancel() {
    const id = this._grabbedId;

    if (!id) return;

    await this.#setItems(this.#grabbedFrom, id);

    this.#release();
    this.#announce(this.localize.term("uiTree_cancelled"));
  }

  #release() {
    this._grabbedId = undefined;
    this._selectedIds = new Set();
    this.#grabbedFrom = [];
  }

  #isHorizontal(id: string) {
    return this.#context.getLevelOf(id)?.direction === "horizontal";
  }

  #onKeyDown(e: KeyboardEvent) {
    if (!this._grabbedId) return;

    const key = this.#isHorizontal(this._grabbedId) ? horizontalKeys[e.key as MoveKey] : e.key;

    if (e.key === "Escape") {
      // Stops the modal or workspace the tree is in from closing too.
      e.preventDefault();
      e.stopPropagation();
      this.#cancel();
    } else if (moveKeys.includes(e.key) && e.shiftKey) {
      e.preventDefault();
      this.#extend(key as MoveKey);
    } else if (moveKeys.includes(e.key)) {
      e.preventDefault();
      this.#move(key as MoveKey, this._grabbedId);
    }
  }

  // Shift and up or down picks up the items above or below as well, or puts them back down.
  #extend(key: MoveKey) {
    if (key !== "ArrowUp" && key !== "ArrowDown") return;

    const siblings = this.#getList(this._grabbedId!);
    const anchor = siblings.findIndex((sibling) => sibling.id === this._grabbedId);
    const extent = siblings.findIndex((sibling) => sibling.id === this.#extentId);
    const next = Math.min(Math.max(extent + (key === "ArrowUp" ? -1 : 1), 0), siblings.length - 1);

    this.#extentId = siblings[next].id;
    this._selectedIds = new Set(
      siblings.slice(Math.min(anchor, next), Math.max(anchor, next) + 1).map((item) => item.id),
    );
    this.#announce(this.localize.term("uiTree_selected", this._selectedIds.size));
  }

  async #move(key: MoveKey, focusId: string) {
    const selection = this.#getSelection();

    if (!selection.length || this.#moving) return;

    const target = this.#getMoveTarget(selection, key);

    const parent = target?.parentId ? (findItem(this.items, target.parentId) ?? null) : null;

    if (!target || !selection.every((item) => this.#context.canDrop(item, parent))) {
      this.#announce(this.localize.term("uiTree_cannotMove"));

      return;
    }

    if (target.parentId && this._collapsedIds.has(target.parentId)) {
      this.toggle(target.parentId);
    }

    const ids = selection.map((item) => item.id);

    await this.#setItems(moveItems(this.items, ids, target.parentId, target.index), focusId);

    const siblings = this.#getList(ids[0]);
    const position = siblings.findIndex((sibling) => sibling.id === ids[0]) + 1;
    const level = getLevel(this.items, ids[0]);

    this.#announce(
      ids.length > 1
        ? this.localize.term("uiTree_movedMany", ids.length, position, siblings.length, level)
        : this.localize.term("uiTree_moved", this.#getLabel(selection[0]), position, siblings.length, level),
    );
  }

  // Up and down move the items past the item above or below in their level, on into the parent's level before or
  // after it at either end, and out of their parent when there's none. Right nests them as the last children of the
  // item above, and left moves them out to after their parent.
  #getMoveTarget(selection: Array<T>, key: MoveKey): MoveTarget | undefined {
    const ids = selection.map((item) => item.id);
    const remaining = ids.reduce((next, id) => removeItem(next, id), this.items);
    const parent = findParent(this.items, ids[0]);
    const parentId = parent?.id ?? null;
    const siblings = getChildren(remaining, parentId);
    const indexOf = (id: string) => siblings.findIndex((sibling) => sibling.id === id);
    const list = this.#getList(ids[0]);
    const first = list.findIndex((item) => item.id === ids[0]);
    const last = list.findIndex((item) => item.id === ids[ids.length - 1]);
    const level = this.#context.getLevelOf(ids[0]);
    const levels = this.#context.getLevels(parentId);
    const previousLevel = level ? levels[levels.indexOf(level) - 1] : undefined;
    const nextLevel = level ? levels[levels.indexOf(level) + 1] : undefined;
    const grandparentId = parent ? (findParent(remaining, parent.id)?.id ?? null) : null;
    const parentIndex = parent ? getChildren(remaining, grandparentId).findIndex((item) => item.id === parent.id) : -1;
    const before = parent ? { parentId: grandparentId, index: parentIndex } : undefined;
    const after = parent ? { parentId: grandparentId, index: parentIndex + 1 } : undefined;

    switch (key) {
      case "ArrowUp": {
        if (first > 0) return { parentId, index: indexOf(list[first - 1].id) };

        if (!previousLevel) return before;

        const end = previousLevel.items[previousLevel.items.length - 1];

        return { parentId, index: end ? indexOf(end.id) + 1 : siblings.length };
      }
      case "ArrowDown": {
        if (last < list.length - 1) return { parentId, index: indexOf(list[last + 1].id) + 1 };

        if (!nextLevel) return after;

        const start = nextLevel.items[0];

        return { parentId, index: start ? indexOf(start.id) : siblings.length };
      }
      case "ArrowRight": {
        const previous = list[first - 1];

        return previous ? { parentId: previous.id, index: previous.children.length } : undefined;
      }
      case "ArrowLeft":
        return after;
    }
  }

  // Moving a row loses its focus, so it's given back once the levels have rendered.
  async #setItems(items: Array<T>, focusId: string) {
    this.#moving = true;

    try {
      this.items = items;
      this.dispatchEvent(new UiTreeChangeEvent(this.items));

      await this.updateComplete;

      const focused = await this.#context.focusHandle(focusId);

      // The arrow keys only reach the tree while the handle has focus.
      if (!focused) {
        this.#drop();
      }
    } finally {
      this.#moving = false;
    }
  }

  #getLabel(item: T) {
    return this.getItemLabel?.(item) ?? "";
  }

  #announce(message: string) {
    this._announcement = message;
  }

  override willUpdate(changed: Map<PropertyKey, unknown>) {
    super.willUpdate(changed);

    this.#context.setState<T>({
      items: this.items,
      maxDepth: this.maxDepth,
      collapsedIds: this._collapsedIds,
      selectedIds: this._selectedIds,
      grabbedId: this._grabbedId,
      legendId: this._grabbedId ? this.#getSelection()[0]?.id : this._focusedId,
      getItemLabel: this.getItemLabel,
      canDrop: this.canDrop,
      canInsert: this.canInsert,
      readonly: this.readonly,
    });
  }

  override render() {
    return html`
      <slot></slot>

      <div id="announcement" role="status">${this._announcement}</div>
    `;
  }

  static override styles = [
    css`
      :host {
        /* The handle and toggle columns, which rows' content and the footer line up after. */
        --ui-tree-gutter: calc(2 * var(--uui-size-layout-2));

        display: flex;
        flex-direction: column;
        gap: var(--uui-size-space-2);
      }

      #announcement {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ];
}

export default UiTreeElement;

declare global {
  interface HTMLElementTagNameMap {
    "ui-tree": UiTreeElement;
  }
}
