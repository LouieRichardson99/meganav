import type { MeganavPropertyEditorElement } from "../property-editor.element.js";
import { createDocumentItem, getUniques } from "../../utils/items.js";
import { UmbPropertyActionBase } from "@umbraco-cms/backoffice/property-action";
import { UMB_PROPERTY_CONTEXT, UMB_PROPERTY_DATASET_CONTEXT } from "@umbraco-cms/backoffice/property";
import {
  UMB_DOCUMENT_WORKSPACE_CONTEXT,
  UmbDocumentTreeRepository,
  type UmbDocumentTreeItemModel,
} from "@umbraco-cms/backoffice/document";

export class MeganavPopulateFromTreePropertyAction extends UmbPropertyActionBase {
  override async execute() {
    const context = await this.getContext(UMB_PROPERTY_CONTEXT);
    const editor = context?.getEditor() as MeganavPropertyEditorElement | undefined;

    if (!editor) return;

    const workspace = await this.getContext(UMB_DOCUMENT_WORKSPACE_CONTEXT);
    const unique = workspace?.getUnique();

    if (!unique) return;

    const dataset = await this.getContext(UMB_PROPERTY_DATASET_CONTEXT);
    const culture = dataset?.getVariantId().culture;

    const repository = new UmbDocumentTreeRepository(this);
    const existing = new Set(getUniques(editor.value));
    const children: Array<UmbDocumentTreeItemModel> = [];
    const take = 100;

    for (let skip = 0; ; skip += take) {
      const { data } = await repository.requestTreeItemsOf({
        parent: {
          unique,
          entityType: "document",
        },
        skip,
        take,
      });

      if (!data) break;

      children.push(...data.items.filter((child) => !existing.has(child.unique)));

      if (skip + take >= data.total) break;
    }

    editor.addItems(children.map((child) => createDocumentItem(child, culture)));
  }
}

export default MeganavPopulateFromTreePropertyAction;
