import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { css, html } from "@umbraco-cms/backoffice/external/lit";
import { MEGANAV_ITEM_CONTEXT } from "meganav";

// A dropdown shows its label, with its children side by side as columns.
export default class MyNavDropdownViewElement extends UmbLitElement {
  static properties = {
    item: { attribute: false },
    label: {},
    detail: {},
    readonly: { type: Boolean },
  };

  #item;

  constructor() {
    super();

    this.consumeContext(MEGANAV_ITEM_CONTEXT, (context) => (this.#item = context));
  }

  render() {
    return html`
      <div id="heading" @click=${() => !this.readonly && this.#item?.editLink()}>
        <strong>${this.label}</strong>
        <small>${this.detail}</small>
      </div>

      <meganav-tree direction="horizontal"></meganav-tree>

      ${
        this.readonly
          ? null
          : html`<uui-button look="placeholder" label="Add column" @click=${() => this.#item?.add()}></uui-button>`
      }
    `;
  }

  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--uui-size-space-2);
    }

    #heading {
      cursor: pointer;
      display: flex;
      flex-direction: column;
      padding: var(--uui-size-space-3) var(--uui-size-space-4);
    }

    meganav-tree::part(list) {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      max-width: 900px;
    }

    uui-button {
      width: 100%;
    }
  `;
}

customElements.define("my-nav-dropdown-view", MyNavDropdownViewElement);
