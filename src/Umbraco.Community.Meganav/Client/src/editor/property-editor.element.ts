import type { MeganavItem, MeganavItemType, MeganavValue } from "../types.js";
import { MeganavEditorContext } from "./editor.context.js";
import { UiTreeChangeEvent, UiTreeInsertEvent } from "../ui-tree/events.js";
import type { UiTreeElement } from "../ui-tree/tree.element.js";
import { withIds } from "../utils/items.js";
import {
  css,
  customElement,
  html,
  property,
  query,
  state,
  type PropertyValues,
} from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import type {
  UmbPropertyEditorConfigCollection,
  UmbPropertyEditorUiElement,
} from "@umbraco-cms/backoffice/property-editor";
import "./item.element.js";
import "../ui-tree/tree.element.js";

@customElement("meganav-property-editor")
export class MeganavPropertyEditorElement extends UmbLitElement implements UmbPropertyEditorUiElement {
  @property({ attribute: false })
  get value(): MeganavValue {
    return this.#context.items;
  }

  set value(value: MeganavValue | undefined) {
    const items = withIds(value, this.#context.items);

    // Ignore our own value being handed back to us, so the tree isn't rebuilt mid-drag.
    if (JSON.stringify(items) === JSON.stringify(this.#context.items)) return;

    this.#context.setState({ items });
  }

  @property({ attribute: false })
  set config(config: UmbPropertyEditorConfigCollection | undefined) {
    this._maxDepth = Number(config?.getValueByAlias("maxDepth")) || undefined;

    this.#context.setState({
      itemTypes: config?.getValueByAlias<Array<MeganavItemType>>("itemTypes") ?? [],
      maxItems: Number(config?.getValueByAlias("maxItems")) || undefined,
      hideTarget: !!config?.getValueByAlias("hideTarget"),
    });
  }

  @property({ type: Boolean, reflect: true })
  readonly = false;

  @state()
  private _items: Array<MeganavItem> = [];

  @state()
  private _maxDepth?: number;

  #context = new MeganavEditorContext(this);

  @query("ui-tree")
  private _tree?: UiTreeElement<MeganavItem>;

  constructor() {
    super();

    // Whether items can be added depends on the item types and max items too, so any change renders again.
    this.observe(this.#context.state, (state) => {
      this._items = state.items;
      this.requestUpdate();
    });

    this.addEventListener(UiTreeInsertEvent.TYPE, (e) => {
      const { parentId, index } = e as UiTreeInsertEvent;

      this.#context.add(parentId, index);
    });
  }

  expandAll() {
    this.#context.expandAll();
  }

  collapseAll() {
    this.#context.collapseAll();
  }

  addItems(items: Array<MeganavItem>) {
    this.#context.addItems(items);
  }

  override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);

    if (changed.has("readonly")) {
      this.#context.setState({ readonly: this.readonly });
    }
  }

  override firstUpdated(changed: PropertyValues<this>) {
    super.firstUpdated(changed);

    this.#context.setTree(this._tree);
  }

  override render() {
    return html`
      <ui-tree
        .items=${this._items}
        .maxDepth=${this._maxDepth}
        .renderItem=${(item: MeganavItem) => html`<meganav-item .item=${item}></meganav-item>`}
        .getItemLabel=${(item: MeganavItem) => this.#context.getName(item) || this.localize.term("meganav_untitled")}
        .canDrop=${(item: MeganavItem, parent: MeganavItem | null) => this.#context.canDrop(item, parent)}
        .canInsert=${(parent: MeganavItem | null) => this.#context.canInsert(parent)}
        ?readonly=${this.readonly}
        @ui-tree-change=${(e: UiTreeChangeEvent<MeganavItem>) => this.#context.setItems(e.items)}
      >
        ${
          this.#context.canInsert(null)
            ? html`<uui-button
                id="add"
                look="placeholder"
                label=${this.localize.term("general_add")}
                @click=${() => this.#context.add(null)}
              ></uui-button>`
            : null
        }
      </ui-tree>
    `;
  }

  static override styles = [
    css`
      :host {
        display: block;
      }
    `,
  ];
}

export default MeganavPropertyEditorElement;

declare global {
  interface HTMLElementTagNameMap {
    "meganav-property-editor": MeganavPropertyEditorElement;
  }
}
