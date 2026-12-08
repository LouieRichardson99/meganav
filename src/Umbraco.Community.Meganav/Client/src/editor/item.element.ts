import type { MeganavItem } from "../types.js";
import { MEGANAV_EDITOR_CONTEXT, type MeganavEditorContext } from "./editor.context.js";
import { MeganavItemContext } from "./item.context.js";
import { isViewFor, type ManifestMeganavItemView } from "./item-view.extension.js";
import { UiTreeLevelElement } from "../ui-tree/tree-level.element.js";
import { css, customElement, html, property, state, type PropertyValues } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { UmbExtensionsElementInitializer } from "@umbraco-cms/backoffice/extension-api";
import { umbExtensionsRegistry } from "@umbraco-cms/backoffice/extension-registry";
import { UUIButtonElement } from "@umbraco-cms/backoffice/external/uui";
import "./item-children.element.js";
import "./ref-node.element.js";

@customElement("meganav-item")
export class MeganavItemElement extends UmbLitElement {
  @property({ attribute: false })
  item?: MeganavItem;

  @property({ type: Boolean, attribute: "hide-actions" })
  hideActions = false;

  @state()
  private _view?: HTMLElement;

  #context?: MeganavEditorContext;

  #itemContext = new MeganavItemContext(this);

  #views?: UmbExtensionsElementInitializer;

  #viewAlias?: string;

  constructor() {
    super();

    this.consumeContext(MEGANAV_EDITOR_CONTEXT, (context) => {
      this.#context = context;

      if (!context) return;

      this.observe(context.state, () => this.requestUpdate(), "meganavEditorState");
    });
  }

  override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);

    this.#itemContext.setItem(this.item);

    if (!this.item || !this.#context) return;

    const itemType = this.#context.getItemType(this.item);
    const alias = itemType?.alias;

    // Using the same controller alias replaces the previous views controller.
    if (!this.#views || alias !== this.#viewAlias) {
      this.#viewAlias = alias;
      this.#views = new UmbExtensionsElementInitializer(
        this,
        umbExtensionsRegistry,
        "meganavItemView",
        (manifest) => isViewFor(manifest as ManifestMeganavItemView, alias),
        (views) => (this._view = views[0]?.component as HTMLElement | undefined),
        "meganavItemViews",
        undefined,
        { single: true },
      );
    }

    this.#views.properties = {
      item: this.item,
      itemType,
      settings: this.item.settings,
      label: this.#getLabel(this.item),
      detail: this.item.url || "",
      icon: this.#context.getIcon(this.item),
      state: this.item.state ?? undefined,
      readonly: this.#context.readonly,
    };
  }

  #getLabel(item: MeganavItem) {
    return this.#context?.getName(item) || this.localize.term("meganav_untitled");
  }

  #action(action: () => void) {
    return (event: Event) => {
      event.stopPropagation();
      action();
    };
  }

  // Clicks on the items of a list the view renders are theirs, not this item's, and its buttons are its own.
  #onViewClick(event: Event) {
    const path = event.composedPath();
    const view = path.indexOf(event.currentTarget as EventTarget);
    const isOwn = (target: EventTarget) => target instanceof UiTreeLevelElement || target instanceof UUIButtonElement;

    if (path.slice(0, view).some(isOwn)) return;

    this.#itemContext.editLink();
  }

  #renderStateTag() {
    switch (this.item?.state) {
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

  #renderActions(item: MeganavItem, hidden: boolean, inView = false) {
    if (this.#context?.readonly || this.hideActions) return null;

    return html`
      <uui-action-bar slot="actions">
        ${
          inView
            ? html`<uui-button
                label=${this.localize.term("defaultdialogs_selectLink")}
                @click=${this.#action(() => this.#itemContext.editLink())}
              >
                <uui-icon name="icon-link"></uui-icon>
              </uui-button>`
            : null
        }

        <uui-button
          label=${this.localize.term(hidden ? "general_show" : "general_hide")}
          @click=${this.#action(() => this.#itemContext.toggleVisibility())}
        >
          <uui-icon name="icon-eye"></uui-icon>
        </uui-button>

        ${
          this.#context?.isEditable(item)
            ? html`<uui-button
                label=${this.localize.term("general_edit")}
                @click=${this.#action(() => this.#itemContext.edit())}
              >
                <uui-icon name="icon-settings"></uui-icon>
              </uui-button>`
            : null
        }

        <uui-button
          label=${this.localize.term("general_remove")}
          @click=${this.#action(() => this.#itemContext.remove())}
        >
          <uui-icon name="icon-trash"></uui-icon>
        </uui-button>
      </uui-action-bar>
    `;
  }

  override render() {
    const item = this.item;

    if (!item || !this.#context) return null;

    const readonly = this.#context.readonly;
    const hidden = item.visible === false;
    const unavailable = !!item.state && item.state !== "published";
    const faded = hidden || unavailable;

    if (this._view) {
      return html`
        <div
          id="view"
          class=${faded ? "faded" : ""}
          ?editable=${!readonly}
          @click=${readonly ? null : this.#onViewClick}
        >
          ${this._view}
        </div>

        ${this.#renderActions(item, hidden, true)}
      `;
    }

    return html`
      <meganav-ref-node
        standalone
        class=${faded ? "faded" : ""}
        name=${this.#getLabel(item)}
        detail=${item.url || ""}
        ?readonly=${readonly}
        @open=${readonly ? null : this.#action(() => this.#itemContext.editLink())}
      >
        <umb-icon slot="icon" name=${this.#context.getIcon(item)}></umb-icon>

        ${this.#renderStateTag()}
        ${
          item.target === "_blank"
            ? html`<uui-tag slot="tag" look="secondary"> ${this.localize.term("relatedlinks_newWindow")} </uui-tag>`
            : null
        }
        ${this.#renderActions(item, hidden)}
      </meganav-ref-node>

      <meganav-item-children></meganav-item-children>
    `;
  }

  static override styles = [
    css`
      :host {
        position: relative;
        display: block;
      }

      meganav-ref-node.faded,
      #view.faded {
        opacity: 0.5;
      }

      #view[editable] {
        cursor: pointer;
      }

      #view + uui-action-bar {
        position: absolute;
        top: var(--uui-size-space-2);
        right: var(--uui-size-space-2);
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
