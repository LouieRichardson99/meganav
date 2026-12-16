import { UiTreeLevelChangeEvent } from "./events.js";
import { UI_TREE_CONTEXT, type UiTreeContext, type UiTreeState } from "./tree.context.js";
import { containsId, type AnyTreeItem } from "./tree.js";
import { UiTreeNodeElement } from "./tree-node.element.js";
import { customElement, property } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { UmbSorterController } from "@umbraco-cms/backoffice/sorter";

let grabOffsetX = 0;

let shifting = false;

const outdentedFrom = new Set<UiTreeLevelElement>();

let levelCount = 0;

// One list of nodes: the tree's top level, or the children of an item in its node's `children` slot. It has no
// shadow root, so its nodes are its own children, as the sorter only looks in its host's shadow root otherwise.
@customElement("ui-tree-level")
export class UiTreeLevelElement extends UmbLitElement {
  #key = String(levelCount++);

  // Its nodes' children are in its light DOM too, so the sorter only takes the nodes directly in it.
  #sorter = new UmbSorterController<AnyTreeItem, HTMLElement>(this, {
    identifier: "UiTree",
    itemSelector: `[data-ui-tree-level="${this.#key}"] > ui-tree-node`,
    getUniqueOfElement: (element) => element.dataset.id,
    getUniqueOfModel: (item) => item.id,
    onRequestMove: ({ item }) => this.#canAccept(item),
    resolvePlacement: ({ item, relatedModel, relatedRect, pointerX, pointerY, horizontalPlaceAfter }) => {
      // Over an item with its children side by side, the drag is for that list, not for placing it beside the item.
      if (this.#isOverOwnList(item, relatedModel, relatedRect, pointerX, pointerY)) return null;

      // An outdented item lands below its old parent's other children, under the pointer, so they don't take it back.
      if (!this.#has(item) && this.#isOutdentedPast(pointerX)) return null;

      return this.#horizontal ? { placeAfter: horizontalPlaceAfter } : true;
    },
    // Newer sorters pin the height of the list a drag starts in, which leaves a gap once the item moves to another list.
    onStart: () => this.style.removeProperty("min-height"),
    onChange: ({ model }) => {
      this.#items = model;
      this.requestUpdate();

      this.dispatchEvent(new UiTreeLevelChangeEvent(this.parentId, model));
    },
  });

  #context?: UiTreeContext;

  #state?: UiTreeState<AnyTreeItem>;

  #items: Array<AnyTreeItem> = [];

  #given?: Array<AnyTreeItem>;

  // The items it was last taken from, so the sorter's own order isn't reset until they change.
  #source: Array<AnyTreeItem> = [];

  #inContent?: boolean;

  constructor() {
    super();

    this.consumeContext(UI_TREE_CONTEXT, (context) => {
      this.#context?.unregister(this);
      this.#context = context;

      if (!context) return;

      context.register(this);

      this.observe(
        context.state,
        (state) => {
          this.#state = state;
          this.requestUpdate();
        },
        "uiTreeState",
      );
    });

    this.addEventListener("dragstart", (e) => this.#onDragStart(e), {
      capture: true,
    });
    this.addEventListener("dragover", (e) => this.#onDragOver(e), {
      capture: true,
    });
    this.addEventListener("dragover", (e) => this.#onDragOverEmpty(e));
    // Added before the sorter's own listener on this element, which it adds when connected, so it can stop it.
    this.addEventListener("dragover", (e) => this.#onDragOverInside(e));
  }

  override createRenderRoot() {
    return this;
  }

  override connectedCallback() {
    this.dataset.uiTreeLevel = this.#key;
    this.#inContent = undefined;

    super.connectedCallback();

    this.#context?.register(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    this.#context?.unregister(this);
  }

  // The items it shows: some of its parent's children (e.g. filtered or split into several levels), or all of them
  // when left out.
  @property({ attribute: false })
  get items(): Array<AnyTreeItem> {
    return this.#items;
  }

  set items(items: Array<AnyTreeItem> | undefined) {
    this.#given = items;
    this.requestUpdate();
  }

  @property({ attribute: false })
  parent: AnyTreeItem | null = null;

  get parentId(): string | null {
    return this.parent?.id ?? null;
  }

  @property({ reflect: true })
  direction: "vertical" | "horizontal" = "vertical";

  @property({ type: Boolean, reflect: true })
  collapsed = false;

  get #isInContent() {
    return (this.#inContent ??= isInContent(this));
  }

  get #horizontal() {
    return this.direction === "horizontal";
  }

  override willUpdate(changed: Map<PropertyKey, unknown>) {
    super.willUpdate(changed);

    const source = this.#given ?? this.#context?.getChildren(this.parentId);

    if (source && !isSame(source, this.#source)) {
      this.#source = source;
      this.#items = source;
      this.#sorter.setModel(source);
    }

    // A level in its parent's content is shown by it, so it's never collapsed.
    this.collapsed = !!this.parent && !this.#isInContent && !!this.#context?.isCollapsed(this.parent.id);
    this.toggleAttribute("empty", !this.#items.length);
    this.setAttribute("role", this.#items.length ? "list" : "none");

    if (changed.has("parent")) {
      this.#context?.register(this);
    }

    if (changed.has("direction")) {
      this.querySelectorAll<UiTreeNodeElement>(":scope > ui-tree-node").forEach((node) => node.requestUpdate());
    }

    if (this.#state?.readonly ?? true) {
      this.#sorter.disable();
    } else {
      this.#sorter.enable();
    }
  }

  async focusHandle(id: string) {
    const node = this.#getItemElement(id);

    if (!node) return;

    await node.updateComplete;

    node.focusHandle();
  }

  hasFocus(id: string) {
    return !!this.#getItemElement(id)?.shadowRoot?.activeElement;
  }

  #canAccept(item: AnyTreeItem): boolean {
    const source = UmbSorterController.activeSorter?.getHostElement();

    if (!(source instanceof UiTreeLevelElement) || source.#context !== this.#context) return false;

    if (containsId(item, this.parentId)) return false;

    return !!this.#context?.canDrop(item, this.parent);
  }

  #isOverOwnList(item: AnyTreeItem, related: AnyTreeItem, rect: DOMRect, x: number, y: number) {
    const level = this.#context?.getLevels(related.id).find((level) => level.#horizontal && level.#canAccept(item));

    if (!level) return false;

    // Its outer quarters are still for placing beside it, as its list could take any item.
    const [start, size, pointer] = this.#horizontal ? [rect.left, rect.width, x] : [rect.top, rect.height, y];

    return pointer >= start + size / 4 && pointer <= start + (size * 3) / 4;
  }

  #onDragStart(e: DragEvent) {
    const element = e.composedPath().find((target) => target instanceof UiTreeNodeElement);

    if (!element) return;

    grabOffsetX = e.clientX - element.getBoundingClientRect().left;
    outdentedFrom.clear();
  }

  // Dragging an item an indent's width to the right nests it under the item above, and to the left moves it out after its parent.
  async #onDragOver(e: DragEvent) {
    const id = UmbSorterController.activeItem?.id as string | undefined;
    const index = this.#items.findIndex((item) => item.id === id);

    if (!id || index === -1 || shifting || this.#horizontal) return;

    const rect = this.#getItemElement(id)?.getBoundingClientRect();

    if (!rect || e.clientY < rect.top || e.clientY > rect.bottom) return;

    const offset = e.clientX - grabOffsetX - rect.left;
    const target = offset > 0 ? this.#getIndentTarget(index) : this.#getOutdentTarget();

    if (!target || Math.abs(offset) < target.indent) return;

    // `moveItemInModel` doesn't ask `onRequestMove`, so the drop rules are checked here.
    if (!target.level.#canAccept(this.#items[index])) return;

    if (offset < 0) {
      outdentedFrom.add(this);
    }

    await target.level.#moveIn(target.index);
  }

  // An empty list has no items for the sorter to find, so dragging over it, or its Add button, moves the item into it.
  async #onDragOverEmpty(e: DragEvent) {
    const item = UmbSorterController.activeItem as AnyTreeItem | undefined;

    if (this.#items.length || !item || !this.#canAccept(item) || this.#isOutdentedPast(e.clientX)) return;

    await this.#moveIn(0);
  }

  async #moveIn(index: number) {
    const activeSorter = UmbSorterController.activeSorter as UmbSorterController<AnyTreeItem, HTMLElement> | undefined;

    if (!activeSorter || shifting) return;

    shifting = true;

    try {
      await this.#sorter.moveItemInModel(index, activeSorter);
    } finally {
      shifting = false;
    }
  }

  // Newer sorters only stop the event after an await, by when the levels around this one have it too, and the outermost
  // one that takes the item would take the drag over, so a level that can take it stops it here. Over a level in a node's
  // content, its own sorter is stopped too, or it would place the item back beside the node.
  #onDragOverInside(e: DragEvent) {
    const item = UmbSorterController.activeItem as AnyTreeItem | undefined;

    if (!item) return;

    if (this.#onDragOverContentLevel(e, item)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    } else if (this.#canAccept(item)) {
      e.stopPropagation();
    }
  }

  // A level in its parent's content has nothing to drag over when it's empty, so dragging over the middle of its parent
  // moves the item into it, and keeps it there while the pointer stays over it rather than the level.
  #onDragOverContentLevel(e: DragEvent, item: AnyTreeItem) {
    const node = e
      .composedPath()
      .find(
        (target): target is UiTreeNodeElement => target instanceof UiTreeNodeElement && target.parentElement === this,
      );

    if (!node?.item) return false;

    const rect = node.getBoundingClientRect();
    const [start, size, pointer] = this.#horizontal
      ? [rect.left, rect.width, e.clientX]
      : [rect.top, rect.height, e.clientY];

    if (pointer < start + size / 4 || pointer > start + (size * 3) / 4) return false;

    const level = this.#context
      ?.getLevels(node.item.id)
      .find(
        (level) =>
          (level.#has(item) ||
            (!level.#items.length && level.#canAccept(item) && !level.#isOutdentedPast(e.clientX))) &&
          level.#isInContent,
      );

    if (!level) return false;

    if (!level.#has(item)) {
      level.#moveIn(0);
    }

    return true;
  }

  #has(item: AnyTreeItem) {
    return this.#items.some((other) => other.id === item.id);
  }

  #getIndentTarget(index: number) {
    const previous = this.#items[index - 1];

    if (!previous) return undefined;

    const parent = this.#getItemElement(previous.id);
    const level = this.#context
      ?.getLevels(previous.id)
      .filter((level) => !level.#horizontal)
      .pop();

    // No boxes when it's collapsed.
    if (!parent || !level?.getClientRects().length) return undefined;

    return {
      level,
      index: level.items.length,
      indent: level.getBoundingClientRect().left - parent.getBoundingClientRect().left,
    };
  }

  #getOutdentTarget() {
    if (!this.parentId) return undefined;

    const level = this.#context?.getLevelOf(this.parentId);

    if (!level || level.#horizontal) return undefined;

    const parent = level.#getItemElement(this.parentId);

    if (!parent) return undefined;

    return {
      level,
      index: level.items.findIndex((item) => item.id === this.parentId) + 1,
      indent: this.getBoundingClientRect().left - parent.getBoundingClientRect().left,
    };
  }

  // Whether the dragged row, outdented from this level, is still left of halfway between its parent's row and this level.
  #isOutdentedPast(pointerX: number) {
    if (!outdentedFrom.has(this) || !this.parentId) return false;

    const level = this.#context?.getLevelOf(this.parentId);
    const parent = level ? level.#getItemElement(this.parentId) : undefined;

    if (!parent) return false;

    return pointerX - grabOffsetX < (parent.getBoundingClientRect().left + this.getBoundingClientRect().left) / 2;
  }

  #getItemElement(id: string) {
    return this.querySelector<UiTreeNodeElement>(`:scope > ui-tree-node[data-id="${id}"]`) ?? undefined;
  }
}

// Whether a level is in its parent's content, like a custom view, rather than in its node's `children` slot.
function isInContent(level: UiTreeLevelElement) {
  let element: Element | null = level;

  while (element && !(element.parentElement instanceof UiTreeNodeElement)) {
    element = element.parentElement ?? (element.getRootNode() as ShadowRoot).host ?? null;
  }

  return !!element && element.slot !== "children";
}

function isSame(a: Array<AnyTreeItem>, b: Array<AnyTreeItem>) {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

export default UiTreeLevelElement;

declare global {
  interface HTMLElementTagNameMap {
    "ui-tree-level": UiTreeLevelElement;
  }
}
