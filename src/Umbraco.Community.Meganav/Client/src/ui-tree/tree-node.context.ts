import type { AnyTreeItem } from "./tree.js";
import { UmbContextBase } from "@umbraco-cms/backoffice/class-api";
import { UmbContextToken } from "@umbraco-cms/backoffice/context-api";
import type { UmbControllerHost } from "@umbraco-cms/backoffice/controller-api";
import { UmbBasicState } from "@umbraco-cms/backoffice/observable-api";

// Provided by each node with its item, so anything inside it, including its children's level, knows whose it is.
export class UiTreeNodeContext extends UmbContextBase<UiTreeNodeContext> {
  #item = new UmbBasicState<AnyTreeItem | undefined>(undefined);

  readonly item = this.#item.asObservable();

  constructor(host: UmbControllerHost) {
    super(host, UI_TREE_NODE_CONTEXT);
  }

  setItem(item: AnyTreeItem | undefined) {
    this.#item.setValue(item);
  }
}

export const UI_TREE_NODE_CONTEXT = new UmbContextToken<UiTreeNodeContext>("UiTreeNodeContext");
