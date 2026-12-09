import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { css, html } from '@umbraco-cms/backoffice/external/lit';
import { MEGANAV_ITEM_CONTEXT } from '@umbraco-community/meganav';

// A dropdown shows its label, with its children side by side as columns.
export default class MyNavDropdownViewElement extends UmbLitElement {
  static properties = {
    label: {},
    detail: {}
  };

  #item;

  constructor() {
    super();

    this.consumeContext(
      MEGANAV_ITEM_CONTEXT,
      (context) => (this.#item = context)
    );
  }

  render() {
    return html`
      <div id="heading">
        <strong>${this.label}</strong>
        <small>${this.detail}</small>
      </div>

      <meganav-item-children direction="horizontal"></meganav-item-children>

      <uui-button
        look="placeholder"
        label="Add column"
        @click=${() => this.#item?.add()}
      ></uui-button>
    `;
  }

  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--uui-size-space-2);
    }

    #heading {
      display: flex;
      flex-direction: column;
      padding: var(--uui-size-space-3) var(--uui-size-space-4);
    }

    meganav-item-children::part(item) {
      border: 1px solid var(--uui-color-border);
      border-radius: var(--uui-border-radius);
      min-width: 14rem;
      padding: var(--uui-size-space-2);
      box-sizing: border-box;
    }

    uui-button {
      width: 100%;
    }
  `;
}

customElements.define('my-nav-dropdown-view', MyNavDropdownViewElement);
