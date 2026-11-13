import type { MeganavItem, MeganavItemType } from "../types.js";
import { findItemType, isAllowedIn } from "../utils/item-types.js";
import type { MeganavItemModalData } from "./item-modal.token.js";
import { css, customElement, html } from "@umbraco-cms/backoffice/external/lit";
import { UMB_ITEM_PICKER_MODAL, UMB_MODAL_MANAGER_CONTEXT, UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";

@customElement("meganav-item-modal")
export class MeganavItemModalElement extends UmbModalBaseElement<MeganavItemModalData, MeganavItem> {
  #getItemType() {
    return findItemType(this.data?.itemTypes ?? [], this.value);
  }

  #getChangeableTypes() {
    const itemTypes = this.data?.itemTypes ?? [];
    const current = this.#getItemType();

    return (this.data?.allowedTypes ?? []).filter((itemType) => {
      if (itemType.id === current?.id) return false;

      const asType = {
        ...this.value,
        itemTypeId: itemType.id,
      };

      return this.value.children.every((child) => isAllowedIn(itemTypes, child, asType));
    });
  }

  async #changeType() {
    const modalManager = await this.getContext(UMB_MODAL_MANAGER_CONTEXT);

    if (!modalManager) return;

    const modal = modalManager.open(this, UMB_ITEM_PICKER_MODAL, {
      data: {
        headline: this.localize.term("meganav_changeType"),
        items: this.#getChangeableTypes().map((itemType) => ({
          label: itemType.name,
          value: itemType.id,
          icon: itemType.icon ?? "icon-link",
        })),
      },
    });

    const result = await modal.onSubmit().catch(() => undefined);

    if (!result) return;

    this.updateValue({ itemTypeId: result.value });
  }

  #renderType() {
    const itemType = this.#getItemType();

    if ((this.data?.allowedTypes.length ?? 0) < 2) return null;

    return html`
      <uui-box>
        <umb-property-layout label=${this.localize.term("meganav_itemType")} orientation="vertical">
          ${
            itemType
              ? this.#renderTypeNode(itemType)
              : html`<uui-button
                  slot="editor"
                  look="placeholder"
                  label=${this.localize.term("meganav_chooseType")}
                  @click=${this.#changeType}
                ></uui-button>`
          }
        </umb-property-layout>
      </uui-box>
    `;
  }

  #renderTypeNode(itemType: MeganavItemType) {
    return html`
      <uui-ref-node slot="editor" standalone name=${itemType.name} @open=${this.#changeType}>
        <umb-icon slot="icon" name=${itemType.icon ?? "icon-link"}></umb-icon>

        <uui-action-bar slot="actions">
          <uui-button label=${this.localize.term("meganav_changeType")} @click=${this.#changeType}>
            <uui-icon name="icon-shuffle"></uui-icon>
          </uui-button>
        </uui-action-bar>
      </uui-ref-node>
    `;
  }

  override render() {
    return html`
      <umb-body-layout headline=${this.data?.name || this.localize.term("meganav_untitled")}>
        ${this.#renderType()}

        <div slot="actions">
          <uui-button label=${this.localize.term("general_close")} @click=${() => this._rejectModal()}></uui-button>

          <uui-button
            look="primary"
            color="positive"
            label=${this.localize.term("general_submit")}
            @click=${() => this._submitModal()}
          ></uui-button>
        </div>
      </umb-body-layout>
    `;
  }

  static override styles = [
    css`
      uui-button[look="placeholder"] {
        width: 100%;
      }
    `,
  ];
}

export default MeganavItemModalElement;

declare global {
  interface HTMLElementTagNameMap {
    "meganav-item-modal": MeganavItemModalElement;
  }
}
