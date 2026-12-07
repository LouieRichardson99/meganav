import type { MeganavItem, MeganavLinkState } from "../types.js";
import { MeganavItemEvent, type MeganavItemAction } from "./events.js";
import { css, customElement, html, property } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import "./ref-node.element.js";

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

  @property()
  state?: MeganavLinkState;

  @property({ type: Boolean })
  editable = false;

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

  #renderStateTag() {
    switch (this.state) {
      case "unpublished":
        return html`<uui-tag slot="tag" look="secondary"> ${this.localize.term("content_unpublished")} </uui-tag>`;
      case "trashed":
        return html`<uui-tag slot="tag" color="danger" look="secondary">
          ${this.localize.term("mediaPicker_trashed")}
        </uui-tag>`;
      case "missing":
        return html`<uui-tag slot="tag" color="danger" look="secondary">
          ${this.localize.term("meganav_notFound")}
        </uui-tag>`;
      default:
        return null;
    }
  }

  #renderActions(hidden: boolean) {
    if (this.readonly) return null;

    return html`
      <uui-action-bar slot="actions">
        <uui-button
          label=${this.localize.term(hidden ? "general_show" : "general_hide")}
          @click=${this.#dispatch("toggleVisibility")}
        >
          <uui-icon name="icon-eye"></uui-icon>
        </uui-button>

        ${
          this.editable
            ? html`<uui-button label=${this.localize.term("general_edit")} @click=${this.#dispatch("edit")}>
                <uui-icon name="icon-settings"></uui-icon>
              </uui-button>`
            : null
        }

        <uui-button label=${this.localize.term("general_remove")} @click=${this.#dispatch("remove")}>
          <uui-icon name="icon-trash"></uui-icon>
        </uui-button>
      </uui-action-bar>
    `;
  }

  override render() {
    if (!this.item) return null;

    const hidden = this.item.visible === false;
    const unavailable = !!this.state && this.state !== "published";

    return html`
      <meganav-ref-node
        standalone
        class=${hidden || unavailable ? "faded" : ""}
        name=${this.name || this.localize.term("meganav_untitled")}
        detail=${this.detail}
        ?readonly=${this.readonly}
        @open=${this.readonly ? null : this.#dispatch("editLink")}
      >
        <umb-icon slot="icon" name=${this.icon}></umb-icon>

        ${this.#renderStateTag()}
        ${
          this.item.target === "_blank"
            ? html`<uui-tag slot="tag" look="secondary"> ${this.localize.term("relatedlinks_newWindow")} </uui-tag>`
            : null
        }
        ${this.#renderActions(hidden)}
      </meganav-ref-node>
    `;
  }

  static override styles = [
    css`
      :host {
        display: block;
      }

      meganav-ref-node.faded {
        opacity: 0.5;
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
