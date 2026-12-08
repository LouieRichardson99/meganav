import type { MeganavItem } from "../types.js";
import { MEGANAV_EDITOR_CONTEXT, type MeganavEditorContext } from "./editor.context.js";
import { UmbContextBase } from "@umbraco-cms/backoffice/class-api";
import { UmbContextToken } from "@umbraco-cms/backoffice/context-api";
import type { UmbControllerHost } from "@umbraco-cms/backoffice/controller-api";
import { UmbBasicState } from "@umbraco-cms/backoffice/observable-api";

// One item and its actions, provided by each `meganav-item` for its view and anything inside it.
export class MeganavItemContext extends UmbContextBase<MeganavItemContext> {
  #item = new UmbBasicState<MeganavItem | undefined>(undefined);

  readonly item = this.#item.asObservable();

  #editor?: MeganavEditorContext;

  constructor(host: UmbControllerHost) {
    super(host, MEGANAV_ITEM_CONTEXT);

    this.consumeContext(MEGANAV_EDITOR_CONTEXT, (editor) => (this.#editor = editor));
  }

  setItem(item: MeganavItem | undefined) {
    this.#item.setValue(item);
  }

  getItem() {
    return this.#item.getValue();
  }

  getItemType() {
    const item = this.getItem();

    return item ? this.#editor?.getItemType(item) : undefined;
  }

  getLabel() {
    const item = this.getItem();

    return item ? (this.#editor?.getName(item) ?? "") : "";
  }

  getIcon() {
    const item = this.getItem();

    return item ? (this.#editor?.getIcon(item) ?? "icon-link") : "icon-link";
  }

  isEditable() {
    const item = this.getItem();

    return !!item && !!this.#editor?.isEditable(item);
  }

  get readonly() {
    return this.#editor?.readonly ?? true;
  }

  // Adds a child at the index, or after the item's other children when it's left out.
  add(index?: number) {
    const item = this.getItem();

    if (item) {
      this.#editor?.add(item.id, index ?? item.children.length);
    }
  }

  editLink() {
    this.#run((id) => this.#editor?.editLink(id));
  }

  edit() {
    this.#run((id) => this.#editor?.edit(id));
  }

  toggleVisibility() {
    this.#run((id) => this.#editor?.toggleVisibility(id));
  }

  remove() {
    this.#run((id) => this.#editor?.remove(id));
  }

  #run(action: (id: string) => unknown) {
    const id = this.getItem()?.id;

    if (id) {
      action(id);
    }
  }
}

export const MEGANAV_ITEM_CONTEXT = new UmbContextToken<MeganavItemContext>("MeganavItemContext");
