import type { MeganavItem } from "../types.js";
import { MEGANAV_ITEM_CONTEXT } from "./item.context.js";
import { css, customElement, html, property, state } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import "../ui-tree/tree-level.element.js";

// The children of the item it's in. Meganav renders it below each item, and a view renders it where it likes, or
// leaves it out to render the children its own way.
@customElement("meganav-item-children")
export class MeganavItemChildrenElement extends UmbLitElement {
  @property({ reflect: true })
  direction: "vertical" | "horizontal" = "vertical";

  @state()
  private _item?: MeganavItem;

  constructor() {
    super();

    this.consumeContext(MEGANAV_ITEM_CONTEXT, (context) => {
      this.observe(context?.item, (item) => (this._item = item), "meganavItem");
    });
  }

  override render() {
    if (!this._item) return null;

    return html`
      <ui-tree-level
        .parent=${this._item}
        direction=${this.direction}
        exportparts="container, item, row, handle, toggle, content"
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

export default MeganavItemChildrenElement;

declare global {
  interface HTMLElementTagNameMap {
    "meganav-item-children": MeganavItemChildrenElement;
  }
}
