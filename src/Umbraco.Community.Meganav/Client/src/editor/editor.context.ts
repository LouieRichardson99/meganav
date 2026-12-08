import type { MeganavItem, MeganavItemType } from "../types.js";
import type { UiTreeElement } from "../ui-tree/tree.element.js";
import { findItem, findParent, insertItem, removeItem, updateItem } from "../ui-tree/tree.js";
import { findItemType, getAllowedTypes, isAllowedIn } from "../utils/item-types.js";
import { setVisible } from "../utils/items.js";
import { MEGANAV_ITEM_MODAL } from "./item-modal.token.js";
import { UmbContextBase } from "@umbraco-cms/backoffice/class-api";
import { UmbContextToken } from "@umbraco-cms/backoffice/context-api";
import type { UmbControllerHost } from "@umbraco-cms/backoffice/controller-api";
import { UmbChangeEvent } from "@umbraco-cms/backoffice/event";
import { UmbId } from "@umbraco-cms/backoffice/id";
import { UmbLocalizationController } from "@umbraco-cms/backoffice/localization-api";
import { UMB_ITEM_PICKER_MODAL, UMB_MODAL_MANAGER_CONTEXT, umbConfirmModal } from "@umbraco-cms/backoffice/modal";
import {
  UMB_LINK_PICKER_MODAL,
  type UmbLinkPickerLink,
  type UmbLinkPickerModalData,
} from "@umbraco-cms/backoffice/multi-url-picker";
import { UmbBasicState } from "@umbraco-cms/backoffice/observable-api";

export interface MeganavEditorState {
  items: Array<MeganavItem>;
  itemTypes: Array<MeganavItemType>;
  maxItems?: number;
  hideTarget: boolean;
  readonly: boolean;
}

// The editor's items and what can be done with them, for the property editor, its items and their views.
export class MeganavEditorContext extends UmbContextBase<MeganavEditorContext> {
  #state = new UmbBasicState<MeganavEditorState>({
    items: [],
    itemTypes: [],
    hideTarget: false,
    readonly: false,
  });

  readonly state = this.#state.asObservable();

  #tree?: UiTreeElement<MeganavItem>;

  #localize = new UmbLocalizationController(this);

  constructor(host: UmbControllerHost) {
    super(host, MEGANAV_EDITOR_CONTEXT);
  }

  setState(state: Partial<MeganavEditorState>) {
    this.#state.setValue({
      ...this.#state.getValue(),
      ...state,
    });
  }

  setTree(tree: UiTreeElement<MeganavItem> | undefined) {
    this.#tree = tree;
  }

  get items() {
    return this.#state.getValue().items;
  }

  get readonly() {
    return this.#state.getValue().readonly;
  }

  getItemType(item: MeganavItem) {
    return findItemType(this.#state.getValue().itemTypes, item);
  }

  getName(item: MeganavItem) {
    return item.title || item.name || "";
  }

  getIcon(item: MeganavItem) {
    if (this.#state.getValue().itemTypes.length > 1) return this.getItemType(item)?.icon ?? "icon-link";

    return item.icon || "icon-link";
  }

  isEditable(item: MeganavItem) {
    const { items, itemTypes } = this.#state.getValue();

    return !!this.getItemType(item)?.settingsType || getAllowedTypes(itemTypes, findParent(items, item.id)).length > 1;
  }

  canInsert(parent: MeganavItem | null) {
    const { itemTypes, readonly } = this.#state.getValue();

    if (readonly || (!parent && this.#isFull)) return false;

    return !itemTypes.length || getAllowedTypes(itemTypes, parent).length > 0;
  }

  canDrop(item: MeganavItem, parent: MeganavItem | null) {
    const movingToRoot = !parent && !this.items.some((root) => root.id === item.id);

    if (movingToRoot && this.#isFull) return false;

    return isAllowedIn(this.#state.getValue().itemTypes, item, parent);
  }

  expandAll() {
    this.#tree?.expandAll();
  }

  collapseAll() {
    this.#tree?.collapseAll();
  }

  setItems(items: Array<MeganavItem>) {
    this.setState({ items });
    this.getHostElement().dispatchEvent(new UmbChangeEvent());
  }

  // Adds items to the end of the top level, as many as max items allows.
  addItems(items: Array<MeganavItem>) {
    const { maxItems } = this.#state.getValue();
    const remaining = maxItems ? maxItems - this.items.length : items.length;
    const added = items.slice(0, Math.max(remaining, 0));

    if (!added.length) return;

    this.setItems([...this.items, ...added]);
  }

  // Asks for the new item's type, link and settings, and adds it at the index, or at the end when it's left out.
  async add(parentId: string | null, index = -1) {
    const parent = parentId ? (findItem(this.items, parentId) ?? null) : null;

    if (!this.canInsert(parent)) return;

    const allowedTypes = getAllowedTypes(this.#state.getValue().itemTypes, parent);
    const itemType = allowedTypes.length > 1 ? await this.#pickItemType(allowedTypes) : allowedTypes[0];

    if (allowedTypes.length > 1 && !itemType) return;

    const item = await this.#openLinkPicker(
      {
        id: UmbId.new(),
        itemTypeId: itemType?.id,
        settings: {},
        children: [],
      },
      true,
    );

    if (!item) return;

    this.setItems(insertItem(this.items, parentId, index, item));

    if (!itemType?.settingsType) return;

    const withSettings = await this.#openItem(item, parent);

    if (withSettings) {
      this.setItems(updateItem(this.items, item.id, withSettings));
    }
  }

  async editLink(id: string) {
    const current = findItem(this.items, id);

    if (!current || this.readonly) return;

    const item = await this.#openLinkPicker(current, false);

    if (!item) return;

    this.setItems(updateItem(this.items, id, item));
  }

  async edit(id: string) {
    const current = findItem(this.items, id);

    if (!current || this.readonly || !this.isEditable(current)) return;

    const item = await this.#openItem(current, findParent(this.items, id));

    if (!item) return;

    this.setItems(updateItem(this.items, id, item));
  }

  toggleVisibility(id: string) {
    const item = findItem(this.items, id);

    if (!item || this.readonly) return;

    this.setItems(updateItem(this.items, id, setVisible(item, item.visible === false)));
  }

  async remove(id: string) {
    const item = findItem(this.items, id);

    if (!item || this.readonly) return;

    if (item.children.length) {
      const confirmed = await umbConfirmModal(this, {
        headline: this.#localize.term("meganav_removeItemHeadline"),
        content: this.#localize.term("meganav_removeItemContent", this.getName(item)),
        color: "danger",
        confirmLabel: this.#localize.term("general_remove"),
      })
        .then(() => true)
        .catch(() => false);

      if (!confirmed) return;
    }

    this.setItems(removeItem(this.items, id));
  }

  get #isFull() {
    const { maxItems } = this.#state.getValue();

    return !!maxItems && this.items.length >= maxItems;
  }

  async #pickItemType(itemTypes: Array<MeganavItemType>): Promise<MeganavItemType | undefined> {
    const modalManager = await this.getContext(UMB_MODAL_MANAGER_CONTEXT);

    if (!modalManager) return undefined;

    const modal = modalManager.open(this, UMB_ITEM_PICKER_MODAL, {
      data: {
        headline: this.#localize.term("meganav_chooseType"),
        items: itemTypes.map((itemType) => ({
          label: itemType.name,
          value: itemType.id,
          icon: itemType.icon ?? "icon-link",
        })),
      },
    });

    const result = await modal.onSubmit().catch(() => undefined);

    return itemTypes.find((itemType) => itemType.id === result?.value);
  }

  async #openLinkPicker(item: MeganavItem, isNew: boolean): Promise<MeganavItem | undefined> {
    const modalManager = await this.getContext(UMB_MODAL_MANAGER_CONTEXT);

    if (!modalManager) return undefined;

    // The anchor is always hidden, as the stored value has nowhere to keep it for content and media links.
    const data: UmbLinkPickerModalData = {
      config: {
        hideTarget: this.#state.getValue().hideTarget,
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

  async #openItem(item: MeganavItem, parent: MeganavItem | null): Promise<MeganavItem | undefined> {
    const modalManager = await this.getContext(UMB_MODAL_MANAGER_CONTEXT);

    if (!modalManager) return undefined;

    const { itemTypes } = this.#state.getValue();

    const modal = modalManager.open(this, MEGANAV_ITEM_MODAL, {
      data: {
        itemTypes,
        allowedTypes: getAllowedTypes(itemTypes, parent),
        name: this.getName(item),
      },
      value: item,
    });

    return modal.onSubmit().catch(() => undefined);
  }
}

export const MEGANAV_EDITOR_CONTEXT = new UmbContextToken<MeganavEditorContext>("MeganavEditorContext");
