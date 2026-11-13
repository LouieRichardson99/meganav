import type { MeganavItem, MeganavValue } from "../types.js";
import { MeganavItemEvent } from "./events.js";
import { UiTreeChangeEvent, UiTreeInsertEvent } from "../ui-tree/events.js";
import type { UiTreeElement } from "../ui-tree/tree.element.js";
import { findItem, insertItem, removeItem, updateItem } from "../ui-tree/tree.js";
import { setVisible, withIds } from "../utils/items.js";
import {
  UMB_LINK_PICKER_MODAL,
  type UmbLinkPickerLink,
  type UmbLinkPickerModalData,
} from "@umbraco-cms/backoffice/multi-url-picker";
import { css, customElement, html, property, query, state } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { UmbId } from "@umbraco-cms/backoffice/id";
import { UMB_MODAL_MANAGER_CONTEXT, umbConfirmModal } from "@umbraco-cms/backoffice/modal";
import { UmbChangeEvent } from "@umbraco-cms/backoffice/event";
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
    return this._items;
  }

  set value(value: MeganavValue | undefined) {
    const items = withIds(value, this._items);

    // Ignore our own value being handed back to us, so the tree isn't rebuilt mid-drag.
    if (JSON.stringify(items) === JSON.stringify(this._items)) return;

    this._items = items;
  }

  @property({ attribute: false })
  set config(config: UmbPropertyEditorConfigCollection | undefined) {
    this._maxItems = Number(config?.getValueByAlias("maxItems")) || undefined;
    this._maxDepth = Number(config?.getValueByAlias("maxDepth")) || undefined;
    this.#hideTarget = !!config?.getValueByAlias("hideTarget");
  }

  @property({ type: Boolean, reflect: true })
  readonly = false;

  @state()
  private _items: Array<MeganavItem> = [];

  @state()
  private _maxItems?: number;

  @state()
  private _maxDepth?: number;

  #hideTarget = false;

  @query("ui-tree")
  private _tree?: UiTreeElement<MeganavItem>;

  constructor() {
    super();

    this.addEventListener(UiTreeInsertEvent.TYPE, (e) => {
      const { parentId, index } = e as UiTreeInsertEvent;

      this.#addItem(parentId, index);
    });

    this.addEventListener(MeganavItemEvent.TYPE, (e) => {
      const { action, id } = e as MeganavItemEvent;

      switch (action) {
        case "editLink":
          return this.#editLink(id);
        case "remove":
          return this.#removeItem(id);
        case "toggleVisibility":
          return this.#toggleVisibility(id);
      }
    });
  }

  expandAll() {
    this._tree?.expandAll();
  }

  collapseAll() {
    this._tree?.collapseAll();
  }

  #getName(item: MeganavItem) {
    return item.title || item.name || "";
  }

  #getIcon(item: MeganavItem) {
    return item.icon || "icon-link";
  }

  #setValue(items: Array<MeganavItem>) {
    this._items = items;
    this.dispatchEvent(new UmbChangeEvent());
  }

  get #isFull() {
    return !!this._maxItems && this._items.length >= this._maxItems;
  }

  #canInsert(parent: MeganavItem | null) {
    return !this.readonly && (!!parent || !this.#isFull);
  }

  #canDrop(item: MeganavItem, parent: MeganavItem | null) {
    const movingToRoot = !parent && !this._items.some((root) => root.id === item.id);

    return !movingToRoot || !this.#isFull;
  }

  async #addItem(parentId: string | null, index: number) {
    const parent = parentId ? (findItem(this._items, parentId) ?? null) : null;

    if (!this.#canInsert(parent)) return;

    const item = await this.#openLinkPicker(
      {
        id: UmbId.new(),
        children: [],
      },
      true,
    );

    if (!item) return;

    this.#setValue(insertItem(this._items, parentId, index, item));
  }

  async #editLink(id: string) {
    const current = findItem(this._items, id);

    if (!current) return;

    const item = await this.#openLinkPicker(current, false);

    if (!item) return;

    this.#setValue(updateItem(this._items, id, item));
  }

  #toggleVisibility(id: string) {
    const item = findItem(this._items, id);

    if (!item) return;

    this.#setValue(updateItem(this._items, id, setVisible(item, item.visible === false)));
  }

  async #removeItem(id: string) {
    const item = findItem(this._items, id);

    if (!item) return;

    if (item.children.length) {
      const confirmed = await umbConfirmModal(this, {
        headline: this.localize.term("meganav_removeItemHeadline"),
        content: this.localize.term("meganav_removeItemContent", this.#getName(item)),
        color: "danger",
        confirmLabel: this.localize.term("general_remove"),
      })
        .then(() => true)
        .catch(() => false);

      if (!confirmed) return;
    }

    this.#setValue(removeItem(this._items, id));
  }

  async #openLinkPicker(item: MeganavItem, isNew: boolean): Promise<MeganavItem | undefined> {
    const modalManager = await this.getContext(UMB_MODAL_MANAGER_CONTEXT);

    if (!modalManager) return undefined;

    // The anchor is always hidden, as the stored value has nowhere to keep it for content and media links.
    const data: UmbLinkPickerModalData = {
      config: {
        hideTarget: this.#hideTarget,
        hideAnchor: true,
      },
      index: null,
      isNew,
    };

    const modal = modalManager.open(this, UMB_LINK_PICKER_MODAL, {
      data,
      value: {
        link: {
          name: item.title ?? null,
          target: item.target ?? null,
          type: item.type ?? null,
          unique: item.unique ?? null,
          url: item.type === "external" ? (item.url ?? null) : null,
        },
      },
    });

    const result = await modal.onSubmit().catch(() => undefined);

    if (!result?.link) return undefined;

    return this.#withLink(item, result.link);
  }

  #withLink(item: MeganavItem, link: UmbLinkPickerLink): MeganavItem {
    const isEntity = (link.type === "document" || link.type === "media") && !!link.unique;
    const unchanged = isEntity && link.unique === item.unique;

    return {
      ...item,
      title: link.name || undefined,
      target: link.target || undefined,
      type: isEntity ? link.type : link.url ? "external" : undefined,
      unique: isEntity ? link.unique : undefined,
      url: isEntity ? (unchanged ? item.url : undefined) : link.url || undefined,
      name: unchanged ? item.name : undefined,
      icon: unchanged ? item.icon : undefined,
      state: unchanged ? item.state : undefined,
    };
  }

  #renderItem(item: MeganavItem) {
    return html`<meganav-item
      .item=${item}
      .name=${this.#getName(item)}
      .detail=${item.url || ""}
      .icon=${this.#getIcon(item)}
      .state=${item.state ?? undefined}
      ?readonly=${this.readonly}
    ></meganav-item>`;
  }

  override render() {
    // `renderItem` is recreated each render so the tree re-renders its rows when the item types change.
    return html`
      <ui-tree
        .items=${this._items}
        .maxDepth=${this._maxDepth}
        .insertLabel=${this.localize.term("meganav_addItem")}
        .toggleLabel=${this.localize.term("meganav_toggleCollapse")}
        .renderItem=${(item: MeganavItem) => this.#renderItem(item)}
        .canDrop=${(item: MeganavItem, parent: MeganavItem | null) => this.#canDrop(item, parent)}
        .canInsert=${(parent: MeganavItem | null) => this.#canInsert(parent)}
        ?readonly=${this.readonly}
        @ui-tree-change=${(e: UiTreeChangeEvent<MeganavItem>) => this.#setValue(e.items)}
      ></ui-tree>

      ${
        this.#canInsert(null)
          ? html`<uui-button
              id="add"
              look="placeholder"
              label=${this.localize.term("general_add")}
              @click=${() => this.#addItem(null, -1)}
            ></uui-button>`
          : null
      }
    `;
  }

  static override styles = [
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--uui-size-space-2);
      }

      #add {
        width: 100%;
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
