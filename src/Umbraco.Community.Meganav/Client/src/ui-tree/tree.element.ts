import { UiTreeChangeEvent, UiTreeLevelChangeEvent } from "./events.js";
import { findItem, setChildren, type AnyTreeItem, type TreeItem } from "./tree.js";
import { css, customElement, html, property } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { UmbId } from "@umbraco-cms/backoffice/id";
import "./tree-level.element.js";

@customElement("ui-tree")
export class UiTreeElement<T extends TreeItem<T> = AnyTreeItem> extends UmbLitElement {
  readonly #treeId = UmbId.new();

  @property({ attribute: false })
  items: Array<T> = [];

  @property({ type: Number, attribute: false })
  maxDepth?: number;

  @property()
  insertLabel = "";

  @property({ attribute: false })
  renderItem?: (item: T) => unknown;

  @property({ attribute: false })
  canDrop?: (item: T, parent: T | null) => boolean;

  @property({ attribute: false })
  canInsert?: (parent: T | null) => boolean;

  @property({ type: Boolean, reflect: true })
  readonly = false;

  constructor() {
    super();

    this.addEventListener(UiTreeLevelChangeEvent.TYPE, (e) => {
      const { parentId, children } = e as UiTreeLevelChangeEvent<T>;

      e.stopPropagation();

      // A sorter's model can hold stale copies of its items when an item moves between levels
      // (it hasn't re-rendered since the other level changed), so only take the order from it
      // and use the current version of each item from the tree.
      const current = children.map((child) => findItem(this.items, child.id) ?? child);

      this.items = setChildren(this.items, parentId, current);
      this.dispatchEvent(new UiTreeChangeEvent(this.items));
    });
  }

  override render() {
    return html`
      <ui-tree-level
        .items=${this.items}
        .treeId=${this.#treeId}
        .depth=${1}
        .maxDepth=${this.maxDepth}
        .insertLabel=${this.insertLabel}
        .renderItem=${this.renderItem}
        .canDrop=${this.canDrop}
        .canInsert=${this.canInsert}
        ?readonly=${this.readonly}
      ></ui-tree-level>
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

export default UiTreeElement;

declare global {
  interface HTMLElementTagNameMap {
    "ui-tree": UiTreeElement;
  }
}
