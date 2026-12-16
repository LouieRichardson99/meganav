import { UiTreeGrabEvent, UiTreeHandleFocusEvent, UiTreeInsertEvent, UiTreeToggleEvent } from "./events.js";
import { UI_TREE_CONTEXT, type UiTreeContext, type UiTreeState } from "./tree.context.js";
import type { AnyTreeItem } from "./tree.js";
import { UiTreeNodeContext } from "./tree-node.context.js";
import type { UiTreeLevelElement } from "./tree-level.element.js";
import { css, customElement, html, property, state } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";

// One item of a level: its move handle, expand toggle and key legend, with the item's content in its default slot and
// its children's level, or an element holding it, in its `children` slot, which it positions by its `direction`.
@customElement("ui-tree-node")
export class UiTreeNodeElement extends UmbLitElement {
  #item?: AnyTreeItem;

  @property({ attribute: false })
  get item(): AnyTreeItem | undefined {
    return this.#item;
  }

  // Its id is set here rather than when it updates, as the sorter reads it as soon as the node is added to its level.
  set item(item: AnyTreeItem | undefined) {
    const old = this.#item;

    this.#item = item;

    if (item) {
      this.dataset.id = item.id;
    }

    this.#nodeContext.setItem(item);
    this.requestUpdate("item", old);
  }

  #context?: UiTreeContext;

  #nodeContext = new UiTreeNodeContext(this);

  #state?: UiTreeState<AnyTreeItem>;

  @state()
  private _hasChildLevel = false;

  constructor() {
    super();

    this.consumeContext(UI_TREE_CONTEXT, (context) => {
      this.#context = context;

      this.observe(
        context?.state,
        (state) => {
          this.#state = state;
          this.requestUpdate();
        },
        "uiTreeState",
      );
    });
  }

  override connectedCallback() {
    super.connectedCallback();

    this.setAttribute("role", "listitem");
  }

  get #level() {
    return this.parentElement as UiTreeLevelElement | null;
  }

  get #horizontal() {
    return this.#level?.direction === "horizontal";
  }

  override willUpdate(changed: Map<PropertyKey, unknown>) {
    super.willUpdate(changed);

    const id = this.item?.id;

    this.toggleAttribute("horizontal", this.#horizontal);
    this.toggleAttribute("readonly", this.#state?.readonly ?? true);
    this.toggleAttribute("selected", !!id && !!this.#state?.selectedIds.has(id));
    this.toggleAttribute("grabbed", !!id && id === this.#state?.grabbedId);
  }

  focusHandle() {
    this.shadowRoot?.querySelector<HTMLElement>(".move")?.focus();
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

  #renderInsert(item: AnyTreeItem, state: UiTreeState<AnyTreeItem>) {
    const parent = this.#level?.parent ?? null;
    const parentId = parent?.id ?? null;

    if (state.readonly || state.canInsert?.(parent) === false) return null;

    return html`<uui-button-inline-create
      ?vertical=${this.#horizontal}
      label=${this.localize.term("uiTree_insert")}
      @click=${() => {
        const index = this.#context?.getChildren(parentId).findIndex((sibling) => sibling.id === item.id) ?? -1;

        this.dispatchEvent(new UiTreeInsertEvent(parentId, index));
      }}
    ></uui-button-inline-create>`;
  }

  override render() {
    const item = this.item;
    const state = this.#state;

    if (!item || !state) return null;

    const label = state.getItemLabel?.(item) ?? "";
    const collapsed = !!this.#context?.isCollapsed(item.id);

    return html`
      ${this.#renderInsert(item, state)}

      <div class="row" part="row">
        <div class="handle" part="handle">
          ${
            state.readonly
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
            item.children.length && this._hasChildLevel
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

        <div class="content" part="content">
          <slot></slot>
        </div>

        ${item.id === state.legendId ? this.#renderLegend() : null}
      </div>

      <slot
        name="children"
        @slotchange=${(e: Event) => (this._hasChildLevel = !!(e.target as HTMLSlotElement).assignedElements().length)}
      ></slot>
    `;
  }

  static override styles = [
    css`
      :host {
        --ui-tree-content-start: var(--ui-tree-gutter);

        position: relative;
        display: block;
      }

      :host([horizontal]) {
        --ui-tree-content-start: 0px;

        flex: 1 1 0;
        min-width: 0;
      }

      uui-button-inline-create {
        position: absolute;
        top: calc(var(--uui-size-space-2) / -2);
        left: var(--ui-tree-gutter);
        right: 0;
        z-index: 1;
        width: auto;
      }

      :host([horizontal]) uui-button-inline-create {
        top: 0;
        bottom: 0;
        left: calc(var(--uui-size-space-4) / -2);
        right: auto;
        height: auto;
      }

      /* The sorter marks the element being dragged with this attribute. */
      :host([drag-placeholder]) {
        opacity: 0.4;
      }

      :host([drag-placeholder]) .content {
        border-radius: var(--uui-border-radius);
        outline: 1px dashed var(--uui-color-border-emphasis);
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
      :host([grabbed]) .move {
        opacity: 1;
        pointer-events: auto;
      }

      :host([selected]) .content {
        border-radius: var(--uui-border-radius);
        outline: 2px solid var(--uui-color-selected);
      }

      :host([grabbed]) .content {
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
      .handle,
      .toggle {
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

      /* Its children are indented one column from its content, or lined up with it when they're side by side. */
      ::slotted([slot="children"]) {
        margin-left: calc(var(--ui-tree-content-start) - var(--uui-size-layout-2));
      }

      ::slotted([slot="children"][direction="horizontal"]) {
        margin-left: var(--ui-tree-content-start);
      }

      /* Items side by side have no room for the handle, which floats outside them as it's only shown when focused. */
      :host([horizontal]) .handle {
        position: absolute;
        top: 0;
        bottom: 0;
        right: 100%;
        z-index: 2;
        align-items: center;
        height: auto;
      }

      :host([horizontal]) .toggle {
        display: none;
      }

      :host([horizontal]) .legend {
        left: 0;
        max-width: 100%;
      }
    `,
  ];
}

export default UiTreeNodeElement;

declare global {
  interface HTMLElementTagNameMap {
    "ui-tree-node": UiTreeNodeElement;
  }
}
