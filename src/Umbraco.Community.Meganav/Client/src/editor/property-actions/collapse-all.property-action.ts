import type { MeganavPropertyEditorElement } from "../property-editor.element.js";
import { UmbPropertyActionBase } from "@umbraco-cms/backoffice/property-action";
import { UMB_PROPERTY_CONTEXT } from "@umbraco-cms/backoffice/property";

export class MeganavCollapseAllPropertyAction extends UmbPropertyActionBase {
  override async execute() {
    const context = await this.getContext(UMB_PROPERTY_CONTEXT);
    const editor = context?.getEditor() as MeganavPropertyEditorElement | undefined;

    editor?.collapseAll();
  }
}

export default MeganavCollapseAllPropertyAction;
