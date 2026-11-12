import type { MeganavItem } from "../types.js";
import { MeganavItemEvent, type MeganavItemAction } from "./events.js";
import { css, customElement, html, property } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";

@customElement("meganav-item")
export class MeganavItemElement extends UmbLitElement {
  @property({ attribute: false })
  item?: MeganavItem;

  @property()
  name = "";

  @property()
  detail = "";

  @property()
  icon = "icon-link";

  @property({ type: Boolean, reflect: true })
  readonly = false;

  #dispatch(action: MeganavItemAction) {
    return (event: Event) => {
      event.stopPropagation();

      if (this.item) {
        this.dispatchEvent(new MeganavItemEvent(action, this.item.id));
      }
    };
  }

  #renderActions() {
    if (this.readonly) return null;

    return html`
      <uui-action-bar slot="actions">
        <uui-button label=${this.localize.term("general_remove")} @click=${this.#dispatch("remove")}>
          <uui-icon name="icon-trash"></uui-icon>
        </uui-button>
      </uui-action-bar>
    `;
  }

  override render() {
    if (!this.item) return null;

    return html`
      <uui-ref-node
        standalone
        name=${this.name || this.localize.term("meganav_untitled")}
        detail=${this.detail}
        ?readonly=${this.readonly}
        @open=${this.readonly ? null : this.#dispatch("editLink")}
      >
        <umb-icon slot="icon" name=${this.icon}></umb-icon>

        ${this.#renderActions()}
      </uui-ref-node>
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

export default MeganavItemElement;

declare global {
  interface HTMLElementTagNameMap {
    "meganav-item": MeganavItemElement;
  }
}
