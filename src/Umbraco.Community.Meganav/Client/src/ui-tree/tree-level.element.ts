import {
  UiTreeGrabEvent,
  UiTreeHandleFocusEvent,
  UiTreeInsertEvent,
  UiTreeLevelChangeEvent,
  UiTreeToggleEvent,
} from "./events.js";
import { containsId, getDepth, type AnyTreeItem, type TreeItem } from "./tree.js";
import { css, customElement, html, property, repeat } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { UmbSorterController } from "@umbraco-cms/backoffice/sorter";

let grabOffsetX = 0;

let shifting = false;

@customElement("ui-tree-level")
export class UiTreeLevelElement<T extends TreeItem<T> = AnyTreeItem> extends UmbLitElement {
  #sorter = new UmbSorterController<T, HTMLElement>(this, {
    identifier: "UiTree",
    itemSelector: ".item",
    containerSelector: ".container",
    getUniqueOfElement: (element) => element.dataset.id,
    getUniqueOfModel: (item) => item.id,
    onRequestMove: ({ item }) => this.#canAccept(item),
    // Newer sorters pin the height of the list a drag starts in, which leaves a gap once the item moves to another list.
    onStart: () => this.shadowRoot?.querySelector<HTMLElement>(".container")?.style.removeProperty("min-height"),
    onChange: ({ model }) => {
      this.#items = model;
      this.requestUpdate();

      this.dispatchEvent(new UiTreeLevelChangeEvent(this.parentId, model));
    },
  });

  constructor() {
    super();

    this.addEventListener("dragstart", (e) => this.#onDragStart(e), {
      capture: true,
    });
    this.addEventListener("dragover", (e) => this.#onDragOver(e), {
      capture: true,
    });
  }

  @property({ type: Array, attribute: false })
  get items(): Array<T> {
    return this.#items;
  }

  set items(value: Array<T> | undefined) {
    const oldValue = this.#items;

    this.#items = value ?? [];
    this.#sorter.setModel(this.#items);
    this.requestUpdate("items", oldValue);
  }

  #items: Array<T> = [];

  @property({ attribute: false })
  parent: T | null = null;

  get parentId(): string | null {
    return this.parent?.id ?? null;
  }

  @property({ attribute: false })
  treeId?: string;

  @property({ type: Number })
  depth = 1;

  @property({ type: Number, attribute: false })
  maxDepth?: number;

  @property({ attribute: false })
  collapsedIds: ReadonlySet<string> = new Set();

  @property({ attribute: false })
  selectedIds: ReadonlySet<string> = new Set();

  @property({ attribute: false })
  grabbedId?: string;

  @property({ attribute: false })
  legendId?: string;

  @property({ attribute: false })
  renderItem?: (item: T) => unknown;

  @property({ attribute: false })
  getItemLabel?: (item: T) => string;

  @property({ attribute: false })
  canDrop?: (item: T, parent: T | null) => boolean;

  @property({ attribute: false })
  canInsert?: (parent: T | null) => boolean;

  @property({ type: Boolean, reflect: true })
  readonly = false;

  override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed);

    if (changed.has("readonly")) {
      if (this.readonly) {
        this.#sorter.disable();
      } else {
        this.#sorter.enable();
      }
    }
  }

  // The item may have just moved to another level, so each level is waited for before it's searched.
  async focusHandle(id: string): Promise<boolean> {
    await this.updateComplete;

    const handle = this.shadowRoot?.querySelector<HTMLElement>(`.item[data-id="${id}"] > .row > .handle > .move`);

    if (handle) {
      handle.focus();

      return true;
    }

    for (const level of this.shadowRoot?.querySelectorAll<UiTreeLevelElement<T>>(".children > ui-tree-level") ?? []) {
      if (await level.focusHandle(id)) return true;
    }

    return false;
  }

  #canAccept(item: T): boolean {
    const source = UmbSorterController.activeSorter?.getHostElement() as UiTreeLevelElement<T> | undefined;

    if (source?.treeId !== this.treeId) return false;

    if (containsId(item, this.parentId)) return false;

    if (this.canDrop && !this.canDrop(item, this.parent)) return false;

    return !this.maxDepth || this.depth + getDepth(item) - 1 <= this.maxDepth;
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
    const activeSorter = UmbSorterController.activeSorter as UmbSorterController<T, HTMLElement> | undefined;

    if (!id || index === -1 || !activeSorter || shifting) return;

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

  #getIndentTarget(index: number) {
    const previous = this.#items[index - 1];

    if (!previous) return undefined;

    const parent = this.#getItemElement(previous.id);
    const level = parent?.querySelector<UiTreeLevelElement<T>>(":scope > .children > ui-tree-level");

    // No level when the max depth is reached, and no boxes when the item is collapsed.
    if (!parent || !level?.getClientRects().length) return undefined;

    return {
      level,
      index: level.items.length,
      indent: level.getBoundingClientRect().left - parent.getBoundingClientRect().left,
    };
  }

  #getOutdentTarget(index: number) {
    if (index !== this.#items.length - 1) return undefined;

    const parent = this.closest<HTMLElement>(".item");
    const root = parent?.getRootNode();
    const host = root instanceof ShadowRoot ? root.host : undefined;

    if (!parent || !(host instanceof UiTreeLevelElement)) return undefined;

    const level = host as UiTreeLevelElement<T>;

    return {
      level,
      index: level.items.findIndex((item) => item.id === this.parentId) + 1,
      indent: this.getBoundingClientRect().left - parent.getBoundingClientRect().left,
    };
  }

  #getItemElement(id: string) {
    return this.shadowRoot?.querySelector<HTMLElement>(`.item[data-id="${id}"]`) ?? undefined;
  }

  #canNest(item: T) {
    return !this.maxDepth || this.depth < this.maxDepth || item.children.length > 0;
  }

  #renderItem(item: T, index: number, canInsert: boolean) {
    const collapsed = this.collapsedIds.has(item.id);
    const label = this.getItemLabel?.(item) ?? "";
    const classes = [
      "item",
      this.selectedIds.has(item.id) ? "selected" : "",
      item.id === this.grabbedId ? "grabbed" : "",
    ];

    return html`
      <div class=${classes.join(" ")} role="listitem" data-id=${item.id}>
        ${
          canInsert
            ? html`<uui-button-inline-create
                label=${this.localize.term("uiTree_insert")}
                @click=${() => this.dispatchEvent(new UiTreeInsertEvent(this.parentId, index))}
              ></uui-button-inline-create>`
            : null
        }

        <div class="row">
          <div class="handle">
            ${
              this.readonly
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

          <div class="toggle">
            ${
              item.children.length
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

          <div class="content">${this.renderItem?.(item)}</div>

          ${item.id === this.legendId ? this.#renderLegend() : null}
        </div>

        ${
          this.#canNest(item)
            ? html`<div class="children" ?hidden=${collapsed}>
                <ui-tree-level
                  .items=${item.children}
                  .parent=${item}
                  .treeId=${this.treeId}
                  .depth=${this.depth + 1}
                  .maxDepth=${this.maxDepth}
                  .collapsedIds=${this.collapsedIds}
                  .selectedIds=${this.selectedIds}
                  .grabbedId=${this.grabbedId}
                  .legendId=${this.legendId}
                  .renderItem=${this.renderItem}
                  .getItemLabel=${this.getItemLabel}
                  .canDrop=${this.canDrop}
                  .canInsert=${this.canInsert}
                  ?readonly=${this.readonly}
                ></ui-tree-level>
              </div>`
            : null
        }
      </div>
    `;
  }

  #renderLegend() {
    if (!this.grabbedId) {
      return html`
        <div class="legend" aria-hidden="true">
          <span>
            <uui-key>space</uui-key>
            ${this.localize.term("general_move")}
          </span>
        </div>
      `;
    }

    return html`
      <div class="legend" aria-hidden="true">
        <span>
          <uui-key>↑</uui-key>
          <uui-key>↓</uui-key>
          ${this.localize.term("general_move")}
        </span>

        <span>
          <uui-key>←</uui-key>
          <uui-key>→</uui-key>
          ${this.localize.term("uiTree_level")}
        </span>

        <span>
          <uui-keyboard-shortcut>
            <uui-key>shift</uui-key>
            <uui-key>↑</uui-key>
            <uui-key>↓</uui-key>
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
    const canInsert = !this.readonly && (this.canInsert?.(this.parent) ?? true);
    const classes = ["container", this.parentId === null ? "root" : "nested", this.#items.length ? "" : "empty"];

    return html`
      <div class=${classes.join(" ")} role=${this.#items.length ? "list" : "none"}>
        ${repeat(
          this.#items,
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

      .content {
        flex: 1 1 auto;
        min-width: 0;
      }

      :host(:not([readonly])) .content {
        cursor: grab;
      }

      .children {
        padding-left: var(--uui-size-layout-2);
      }

      .children[hidden] {
        display: none;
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
