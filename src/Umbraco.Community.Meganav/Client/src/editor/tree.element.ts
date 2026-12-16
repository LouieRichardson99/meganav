import type { MeganavItem } from "../types.js";
import { findItem } from "../ui-tree/tree.js";
import { UI_TREE_NODE_CONTEXT } from "../ui-tree/tree-node.context.js";
import { MEGANAV_EDITOR_CONTEXT, type MeganavEditorContext } from "./editor.context.js";
import type { MeganavItemElement } from "./item.element.js";
import {
  css,
  customElement,
  html,
  nothing,
  property,
  repeat,
  state,
  type PropertyValues,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import "../ui-tree/tree-level.element.js";
import "../ui-tree/tree-node.element.js";
import "./item.element.js";

// A list of items: the editor's top level, or an item's children. Each item's children are another `meganav-tree`
// below it, unless the item has a view, which renders its own `meganav-tree` where it likes, or leaves it out. Its
// parent is the item of the node it's in, so a view's is the view's item. A view can pass some of the children in
// `items`, e.g. filtered or split into several lists.
@customElement("meganav-tree")
export class MeganavTreeElement extends UmbLitElement {
  @property({ attribute: false })
  items?: Array<MeganavItem>;

  @property({ reflect: true })
  direction: "vertical" | "horizontal" = "vertical";

  @state()
  private _parent: MeganavItem | null = null;

  #context?: MeganavEditorContext;

  #viewIds = new Set<string>();

  constructor() {
    super();

    this.consumeContext(MEGANAV_EDITOR_CONTEXT, (context) => {
      this.#context = context;

      this.observe(
        context?.state,
        () => {
          if (!this.items) {
            this.requestUpdate();
          }
        },
        "meganavEditorState",
      );
    });

    this.consumeContext(UI_TREE_NODE_CONTEXT, (context) => {
      this.observe(context?.item, (item) => (this._parent = (item as MeganavItem | undefined) ?? null), "uiTreeNode");
    });
  }

  override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);

    this.toggleAttribute("nested", !!this._parent);
  }

  #getItems() {
    if (this.items) return this.items;

    const items = this.#context?.items ?? [];

    return this._parent ? (findItem(items, this._parent.id)?.children ?? []) : items;
  }

  #onViewChange(id: string, e: Event) {
    if ((e.target as MeganavItemElement).hasView) {
      this.#viewIds.add(id);
    } else {
      this.#viewIds.delete(id);
    }

    this.requestUpdate();
  }

  override render() {
    const items = this.#getItems();

    this.#viewIds = new Set(items.filter((item) => this.#viewIds.has(item.id)).map((item) => item.id));

    return html`
      <ui-tree-level part="list" .parent=${this._parent} .items=${items} direction=${this.direction}>
        ${repeat(
          items,
          (item) => item.id,
          (item) => html`
            <ui-tree-node .item=${item} exportparts="row, handle, toggle, content">
              <meganav-item .item=${item} @view-change=${(e: Event) => this.#onViewChange(item.id, e)}></meganav-item>

              ${
                this.#viewIds.has(item.id)
                  ? nothing
                  : html`<meganav-tree
                      slot="children"
                      .items=${item.children}
                      exportparts="list, row, handle, toggle, content"
                    ></meganav-tree>`
              }
            </ui-tree-node>
          `,
        )}
      </ui-tree-level>
    `;
  }

  static override styles = [
    css`
      :host {
        display: block;
      }

      /* In a view, it's indented one column from the view, as it is from an item's content when it's in its node. */
      :host([nested]:not([slot="children"]):not([direction="horizontal"])) {
        margin-left: calc(-1 * var(--uui-size-layout-2));
      }

      ui-tree-level {
        display: flex;
        flex-direction: column;
        gap: var(--uui-size-space-2);
      }

      :host([slot="children"]) ui-tree-level:not([empty]) {
        padding-top: var(--uui-size-space-2);
      }

      :host([direction="horizontal"]) ui-tree-level {
        flex-direction: row;
        flex-wrap: wrap;
        gap: var(--uui-size-space-4);
      }

      /* Without items there'd be nothing to drag over, so an empty list side by side keeps some room to drop into. */
      :host([direction="horizontal"]) ui-tree-level[empty] {
        min-height: var(--uui-size-layout-2);
      }

      ui-tree-level[collapsed] {
        display: none;
      }
    `,
  ];
}

export default MeganavTreeElement;

declare global {
  interface HTMLElementTagNameMap {
    "meganav-tree": MeganavTreeElement;
  }
}
