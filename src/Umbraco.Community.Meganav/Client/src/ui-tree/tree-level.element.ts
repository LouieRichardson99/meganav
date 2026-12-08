import {
  UiTreeGrabEvent,
  UiTreeHandleFocusEvent,
  UiTreeInsertEvent,
  UiTreeLevelChangeEvent,
  UiTreeToggleEvent,
} from "./events.js";
import { UI_TREE_CONTEXT, type UiTreeContext, type UiTreeState } from "./tree.context.js";
import { containsId, getDepth, type AnyTreeItem } from "./tree.js";
import { css, customElement, html, property, repeat } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { UmbSorterController } from "@umbraco-cms/backoffice/sorter";

let grabOffsetX = 0;

let shifting = false;

// One list of items: the tree's top level, or the children of an item, rendered by the item wherever it likes.
@customElement("ui-tree-level")
export class UiTreeLevelElement extends UmbLitElement {
  #sorter = new UmbSorterController<AnyTreeItem, HTMLElement>(this, {
    identifier: "UiTree",
    itemSelector: ".item",
    containerSelector: ".container",
    getUniqueOfElement: (element) => element.dataset.id,
    getUniqueOfModel: (item) => item.id,
    onRequestMove: ({ item }) => this.#canAccept(item),
    resolvePlacement: ({ item, relatedModel, relatedRect, pointerX, pointerY, horizontalPlaceAfter }) => {
      // Over an item with its children side by side inside it, the drag is for that list, not for placing it beside the item.
      if (this.#isOverOwnList(item, relatedModel, relatedRect, pointerX, pointerY)) return null;

      return this.#horizontal ? { placeAfter: horizontalPlaceAfter } : true;
    },
    // Newer sorters pin the height of the list a drag starts in, which leaves a gap once the item moves to another list.
    onStart: () => this.shadowRoot?.querySelector<HTMLElement>(".container")?.style.removeProperty("min-height"),
    onChange: ({ model }) => {
      this.#items = model;
      this.requestUpdate();

      this.dispatchEvent(new UiTreeLevelChangeEvent(this.parentId, model));
    },
  });

  #context?: UiTreeContext;

  #state?: UiTreeState<AnyTreeItem>;

  #items: Array<AnyTreeItem> = [];

  // The array the items were last taken from, so the sorter's own order isn't reset until the tree changes.
  #source?: Array<AnyTreeItem>;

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

      this.observe(context.childLevelIds, () => this.requestUpdate(), "uiTreeChildLevelIds");
    });

    this.addEventListener("dragstart", (e) => this.#onDragStart(e), {
      capture: true,
    });
    this.addEventListener("dragover", (e) => this.#onDragOver(e), {
      capture: true,
    });
    this.addEventListener("dragover", () => this.#onDragOverEmpty());
  }

  override connectedCallback() {
    super.connectedCallback();

    this.#context?.register(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    this.#context?.unregister(this);
  }

  get items(): Array<AnyTreeItem> {
    return this.#items;
  }

  @property({ attribute: false })
  parent: AnyTreeItem | null = null;

  get parentId(): string | null {
    return this.parent?.id ?? null;
  }

  get depth() {
    return this.#context?.getDepth(this.parentId) ?? 1;
  }

  @property({ reflect: true })
  direction: "vertical" | "horizontal" = "vertical";

  @property({ type: Boolean, reflect: true })
  collapsed = false;

  get #horizontal() {
    return this.direction === "horizontal";
  }

  get #readonly() {
    return this.#state?.readonly ?? true;
  }

  override willUpdate(changed: Map<PropertyKey, unknown>) {
    super.willUpdate(changed);

    const source = this.#context?.getChildren(this.parentId);

    if (source && source !== this.#source) {
      this.#source = source;
      this.#items = source;
      this.#sorter.setModel(source);
    }

    this.collapsed = !!this.parent && !!this.#context?.isCollapsed(this.parent.id);

    if (changed.has("parent")) {
      this.toggleAttribute("nested", !!this.parent);
      this.#context?.register(this);
    }

    if (this.#readonly) {
      this.#sorter.disable();
    } else {
      this.#sorter.enable();
    }
  }

  focusHandle(id: string): boolean {
    const handle = this.shadowRoot?.querySelector<HTMLElement>(`.item[data-id="${id}"] > .row > .handle > .move`);

    handle?.focus();

    return !!handle;
  }

  #canAccept(item: AnyTreeItem): boolean {
    const source = UmbSorterController.activeSorter?.getHostElement();
    const canDrop = this.#state?.canDrop;
    const maxDepth = this.#state?.maxDepth;

    if (!(source instanceof UiTreeLevelElement) || source.#context !== this.#context) return false;

    if (containsId(item, this.parentId)) return false;

    if (canDrop && !canDrop(item, this.parent)) return false;

    return !maxDepth || this.depth + getDepth(item) - 1 <= maxDepth;
  }

  #isOverOwnList(item: AnyTreeItem, related: AnyTreeItem, rect: DOMRect, x: number, y: number) {
    const level = this.#context?.getChildLevel(related.id);

    if (!level || !level.#horizontal) return false;

    // Its outer quarters are still for placing beside it, as its list could take any item.
    const [start, size, pointer] = this.#horizontal ? [rect.left, rect.width, x] : [rect.top, rect.height, y];

    if (pointer < start + size / 4 || pointer > start + (size * 3) / 4) return false;

    return level.#canAccept(item);
  }

  #onDragStart(e: DragEvent) {
    const element = e.composedPath().find((target) => (target as Element).classList?.contains("item")) as
      HTMLElement | undefined;

    if (!element) return;

    grabOffsetX = e.clientX - element.getBoundingClientRect().left;
  }

  // Dragging an item an indent's width to the right nests it under the item above, and to the left moves it out after its parent.
  async #onDragOver(e: DragEvent) {
    const id = UmbSorterController.activeItem?.id as string | undefined;
    const index = this.#items.findIndex((item) => item.id === id);
    const activeSorter = UmbSorterController.activeSorter as UmbSorterController<AnyTreeItem, HTMLElement> | undefined;

    if (!id || index === -1 || !activeSorter || shifting || this.#horizontal) return;

    const rect = this.#getItemElement(id)?.getBoundingClientRect();

    if (!rect || e.clientY < rect.top || e.clientY > rect.bottom) return;

    const offset = e.clientX - grabOffsetX - rect.left;
    const target = offset > 0 ? this.#getIndentTarget(index) : this.#getOutdentTarget(index);

    if (!target || Math.abs(offset) < target.indent) return;

    // `moveItemInModel` doesn't ask `onRequestMove`, so the drop rules are checked here.
    if (!target.level.#canAccept(this.#items[index])) return;

    shifting = true;

    try {
      await target.level.#sorter.moveItemInModel(target.index, activeSorter);
    } finally {
      shifting = false;
    }
  }

  // An empty list has no items for the sorter to find, so dragging over it, or its Add button, moves the item into it.
  async #onDragOverEmpty() {
    const item = UmbSorterController.activeItem as AnyTreeItem | undefined;
    const activeSorter = UmbSorterController.activeSorter as UmbSorterController<AnyTreeItem, HTMLElement> | undefined;

    if (this.#items.length || !item || !activeSorter || shifting || !this.#canAccept(item)) return;

    shifting = true;

    try {
      await this.#sorter.moveItemInModel(0, activeSorter);
    } finally {
      shifting = false;
    }
  }

  #getIndentTarget(index: number) {
    const previous = this.#items[index - 1];

    if (!previous) return undefined;

    const parent = this.#getItemElement(previous.id);
    const level = this.#context?.getChildLevel(previous.id);

    // No level when the item doesn't render its children, and no boxes when it's collapsed.
    if (!parent || !level?.getClientRects().length || level.#horizontal) return undefined;

    return {
      level,
      index: level.items.length,
      indent: level.getBoundingClientRect().left - parent.getBoundingClientRect().left,
    };
  }

  #getOutdentTarget(index: number) {
    if (index !== this.#items.length - 1 || !this.parentId) return undefined;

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

  #getItemElement(id: string) {
    return this.shadowRoot?.querySelector<HTMLElement>(`.item[data-id="${id}"]`) ?? undefined;
  }

  // Without a `renderItem`, the tree is a plain list of labels, with each item's children below it.
  #renderContent(item: AnyTreeItem, label: string) {
    const renderItem = this.#state?.renderItem;

    if (renderItem) return renderItem(item);

    return html`${label}<ui-tree-level .parent=${item}></ui-tree-level>`;
  }

  #renderItem(item: AnyTreeItem, index: number, canInsert: boolean) {
    const state = this.#state!;
    const collapsed = !!this.#context?.isCollapsed(item.id);
    const label = state.getItemLabel?.(item) ?? "";
    const classes = [
      "item",
      state.selectedIds.has(item.id) ? "selected" : "",
      item.id === state.grabbedId ? "grabbed" : "",
    ];

    return html`
      <div class=${classes.join(" ")} part="item" role="listitem" data-id=${item.id}>
        ${
          canInsert
            ? html`<uui-button-inline-create
                ?vertical=${this.#horizontal}
                label=${this.localize.term("uiTree_insert")}
                @click=${() => this.dispatchEvent(new UiTreeInsertEvent(this.parentId, index))}
              ></uui-button-inline-create>`
            : null
        }

        <div class="row" part="row">
          <div class="handle" part="handle">
            ${
              this.#readonly
                ? null
                : html`<uui-button
                    class="move"
                    compact
                    label=${this.localize.term("uiTree_move", label)}
                    @click=${() => this.dispatchEvent(new UiTreeGrabEvent(item.id))}
                    @focus=${() => this.dispatchEvent(new UiTreeHandleFocusEvent(item.id, true))}
                    @blur=${() => this.dispatchEvent(new UiTreeHandleFocusEvent(item.id, false))}
                  >
                    <uui-icon name="icon-navigation"></uui-icon>
                  </uui-button>`
            }
          </div>

          <div class="toggle" part="toggle">
            ${
              item.children.length && this.#context?.hasChildLevel(item.id)
                ? html`<uui-button
                    compact
                    label=${this.localize.term(collapsed ? "uiTree_expand" : "uiTree_collapse", label)}
                    @click=${() => this.dispatchEvent(new UiTreeToggleEvent(item.id))}
                  >
                    <uui-symbol-expand .open=${!collapsed}></uui-symbol-expand>
                  </uui-button>`
                : null
            }
          </div>

          <div class="content" part="content">${this.#renderContent(item, label)}</div>

          ${item.id === state.legendId ? this.#renderLegend() : null}
        </div>
      </div>
    `;
  }

  #renderLegend() {
    if (!this.#state?.grabbedId) {
      return html`
        <div class="legend" aria-hidden="true">
          <span>
            <uui-key>space</uui-key>
            ${this.localize.term("general_move")}
          </span>
        </div>
      `;
    }

    const [along, across] = this.#horizontal
      ? [
          ["←", "→"],
          ["↑", "↓"],
        ]
      : [
          ["↑", "↓"],
          ["←", "→"],
        ];

    return html`
      <div class="legend" aria-hidden="true">
        <span>
          <uui-key>${along[0]}</uui-key>
          <uui-key>${along[1]}</uui-key>
          ${this.localize.term("general_move")}
        </span>

        <span>
          <uui-key>${across[0]}</uui-key>
          <uui-key>${across[1]}</uui-key>
          ${this.localize.term("uiTree_level")}
        </span>

        <span>
          <uui-keyboard-shortcut>
            <uui-key>shift</uui-key>
            <uui-key>${along[0]}</uui-key>
            <uui-key>${along[1]}</uui-key>
          </uui-keyboard-shortcut>
          ${this.localize.term("buttons_select")}
        </span>

        <span>
          <uui-key>space</uui-key>
          ${this.localize.term("uiTree_drop")}
        </span>

        <span>
          <uui-key>esc</uui-key>
          ${this.localize.term("general_cancel")}
        </span>
      </div>
    `;
  }

  override render() {
    // The container is always rendered, as the sorter looks for it when it connects.
    const canInsert = !!this.#state && !this.#readonly && (this.#state.canInsert?.(this.parent) ?? true);
    const classes = ["container", this.parentId === null ? "root" : "nested", this.#items.length ? "" : "empty"];

    return html`
      <div class=${classes.join(" ")} part="container" role=${this.#items.length ? "list" : "none"}>
        ${repeat(
          this.#state ? this.#items : [],
          (item) => item.id,
          (item, index) => this.#renderItem(item, index, canInsert),
        )}
      </div>
    `;
  }

  static override styles = [
    css`
      :host {
        display: block;
      }

      :host([collapsed]) {
        display: none;
      }

      .container {
        display: flex;
        flex-direction: column;
        gap: var(--uui-size-space-2);
      }

      .container.nested:not(.empty) {
        padding-top: var(--uui-size-space-2);
      }

      .item {
        position: relative;
      }

      /* The sorter marks the element being dragged with this attribute. */
      .item[drag-placeholder] {
        opacity: 0.4;
      }

      .item[drag-placeholder] > .row > .content {
        border-radius: var(--uui-border-radius);
        outline: 1px dashed var(--uui-color-border-emphasis);
      }

      uui-button-inline-create {
        position: absolute;
        top: calc(var(--uui-size-space-2) / -2);
        left: var(--ui-tree-gutter);
        right: 0;
        z-index: 1;
        width: auto;
      }

      .row {
        position: relative;
        display: flex;
        align-items: center;
      }

      .handle {
        flex: 0 0 var(--uui-size-layout-2);
        display: flex;
        justify-content: center;
      }

      /* Only shown when focused, as dragging the row works without it. */
      .move {
        opacity: 0;
        pointer-events: none;
      }

      .move:focus-within,
      .grabbed > .row > .handle > .move {
        opacity: 1;
        pointer-events: auto;
      }

      .selected > .row > .content {
        border-radius: var(--uui-border-radius);
        outline: 2px solid var(--uui-color-selected);
      }

      .grabbed > .row > .content {
        outline-color: var(--uui-color-focus);
      }

      .legend {
        font-size: var(--uui-type-small-size);
        background-color: var(--uui-color-surface-alt);
        border: 1px solid var(--uui-color-border);
        border-radius: var(--uui-border-radius);
        color: var(--uui-color-text-alt);
        position: absolute;
        bottom: calc(100% + var(--uui-size-space-3));
        left: var(--ui-tree-gutter);
        right: 0;
        z-index: 2;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: var(--uui-size-space-2) var(--uui-size-space-4);
        width: max-content;
        max-width: calc(100% - var(--ui-tree-gutter));
        margin: 0 auto;
        padding: var(--uui-size-space-2) var(--uui-size-space-3);
        box-sizing: border-box;
        box-shadow: var(--uui-shadow-depth-3);
        pointer-events: none;
      }

      .legend span {
        display: flex;
        align-items: center;
        gap: var(--uui-size-space-1);
      }

      .toggle {
        flex: 0 0 var(--uui-size-layout-2);
        display: flex;
        justify-content: center;
      }

      /* The item's content includes its children, so the handle and toggle line up with its first row instead. */
      .row > .handle,
      .row > .toggle {
        align-self: flex-start;
        align-items: center;
        height: var(--ui-tree-row-height, var(--uui-size-16));
      }

      .content {
        flex: 1 1 auto;
        min-width: 0;
      }

      :host(:not([readonly])) .content {
        cursor: grab;
      }

      /* Children are rendered in their item's content, so they're pulled back to be indented one column from it. */
      :host([nested]:not([direction="horizontal"])) {
        margin-left: calc(var(--uui-size-layout-2) - var(--ui-tree-gutter));
      }

      /* Without items there'd be nothing to drag over, so an empty list side by side keeps some room to drop into. */
      :host([nested][direction="horizontal"]) .container.empty {
        min-height: var(--uui-size-layout-2);
      }

      :host([direction="horizontal"]) {
        display: flex;
        gap: var(--uui-size-space-4);
      }

      :host([direction="horizontal"][collapsed]) {
        display: none;
      }

      :host([direction="horizontal"]) .container {
        flex: 1 1 auto;
        flex-direction: row;
        flex-wrap: wrap;
        gap: var(--uui-size-space-4);
        min-width: 0;
      }

      :host([direction="horizontal"]) .item {
        flex: 1 1 0;
        min-width: 0;
      }

      /* Items side by side have no room for the handle, which floats outside them as it's only shown when focused. */
      :host([direction="horizontal"]) .item > .row > .handle {
        position: absolute;
        top: 0;
        bottom: 0;
        right: 100%;
        z-index: 2;
        align-items: center;
        height: auto;
      }

      :host([direction="horizontal"]) .item > .row > .toggle {
        display: none;
      }

      :host([direction="horizontal"]) .item > .row > .legend {
        left: 0;
        max-width: 100%;
      }

      :host([direction="horizontal"]) uui-button-inline-create {
        top: 0;
        bottom: 0;
        left: calc(var(--uui-size-space-4) / -2);
        right: auto;
        height: auto;
      }
    `,
  ];
}

export default UiTreeLevelElement;

declare global {
  interface HTMLElementTagNameMap {
    "ui-tree-level": UiTreeLevelElement;
  }
}
