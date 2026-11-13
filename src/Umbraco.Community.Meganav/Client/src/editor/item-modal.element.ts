import type { MeganavItem, MeganavItemType } from "../types.js";
import { findItemType, isAllowedIn } from "../utils/item-types.js";
import type { MeganavItemModalData } from "./item-modal.token.js";
import { css, customElement, html, ifDefined, repeat, state } from "@umbraco-cms/backoffice/external/lit";
import { UMB_ITEM_PICKER_MODAL, UMB_MODAL_MANAGER_CONTEXT, UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";
import { UmbDocumentTypeDetailRepository } from "@umbraco-cms/backoffice/document-type";
import type { UmbPropertyValueData } from "@umbraco-cms/backoffice/property";
import type { UmbPropertyTypeModel } from "@umbraco-cms/backoffice/content-type";

interface SettingsGroup {
  id: string | null;
  name: string;
}

type PropertyValues = Array<UmbPropertyValueData>;

@customElement("meganav-item-modal")
export class MeganavItemModalElement extends UmbModalBaseElement<MeganavItemModalData, MeganavItem> {
  @state()
  private _groups: Array<SettingsGroup> = [];

  @state()
  private _properties: Array<UmbPropertyTypeModel> = [];

  @state()
  private _values: PropertyValues = [];

  @state()
  private _loading = false;

  #loadId = 0;

  override connectedCallback() {
    super.connectedCallback();

    this._values = Object.entries(this.value.settings ?? {}).map(([alias, value]) => ({
      alias,
      value,
    }));

    this.#load();
  }

  #getItemType() {
    return findItemType(this.data?.itemTypes ?? [], this.value);
  }

  async #load() {
    const loadId = ++this.#loadId;
    const settingsType = this.#getItemType()?.settingsType;

    this._groups = [];
    this._properties = [];
    this._loading = false;

    if (!settingsType) return;

    this._loading = true;

    const { data } = await new UmbDocumentTypeDetailRepository(this).requestByUnique(settingsType);

    if (loadId !== this.#loadId) return;

    if (!data) {
      this._loading = false;
      return;
    }

    const groups = data.containers
      .filter((container) => container.type === "Group")
      .sort((a, b) => a.sortOrder - b.sortOrder);

    this._groups = [
      {
        id: null,
        name: "",
      },
      ...groups.map((group) => ({
        id: group.id,
        name: group.name,
      })),
    ];

    this._properties = [...data.properties].sort((a, b) => a.sortOrder - b.sortOrder);

    this._loading = false;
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
    this.#load();
  }

  #submit() {
    const aliases = new Set(this._properties.map((property) => property.alias));

    this.updateValue({
      settings: Object.fromEntries(
        this._values.filter(({ alias }) => aliases.has(alias)).map(({ alias, value }) => [alias, value]),
      ),
    });

    this._submitModal();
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

  #renderSettings() {
    if (!this._properties.length) return null;

    return html`
      <umb-property-dataset
        .value=${this._values}
        @change=${(e: Event) => (this._values = (e.target as HTMLElement & { value: PropertyValues }).value)}
      >
        ${repeat(
          this._groups,
          (group) => group.id,
          (group) => this.#renderGroup(group),
        )}
      </umb-property-dataset>
    `;
  }

  #getGroupId(property: UmbPropertyTypeModel) {
    const id = property.container?.id;

    return this._groups.some((group) => group.id === id) ? id! : null;
  }

  #renderGroup(group: SettingsGroup) {
    const properties = this._properties.filter((property) => this.#getGroupId(property) === group.id);

    if (!properties.length) return null;

    return html`
      <uui-box headline=${ifDefined(group.name || undefined)}>
        ${repeat(
          properties,
          (property) => property.alias,
          (property) =>
            html`<umb-property-type-based-property .property=${property}></umb-property-type-based-property>`,
        )}
      </uui-box>
    `;
  }

  override render() {
    return html`
      <umb-body-layout headline=${this.data?.name || this.localize.term("meganav_untitled")}>
        ${this._loading ? html`<uui-loader-bar></uui-loader-bar>` : null} ${this.#renderType()}
        ${this.#renderSettings()}

        <div slot="actions">
          <uui-button label=${this.localize.term("general_close")} @click=${() => this._rejectModal()}></uui-button>

          <uui-button
            look="primary"
            color="positive"
            label=${this.localize.term("general_submit")}
            @click=${this.#submit}
          ></uui-button>
        </div>
      </umb-body-layout>
    `;
  }

  static override styles = [
    css`
      umb-property-dataset uui-box + uui-box,
      uui-box + umb-property-dataset {
        margin-top: var(--uui-size-space-5);
      }

      umb-property-dataset {
        display: block;
      }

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
