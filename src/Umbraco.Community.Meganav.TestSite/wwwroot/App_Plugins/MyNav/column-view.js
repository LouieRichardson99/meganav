import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { css, html } from "@umbraco-cms/backoffice/external/lit";
import { MEGANAV_ITEM_CONTEXT } from "meganav";

// A column shows its heading setting, with its links below it.
export default class MyNavColumnViewElement extends UmbLitElement {
  static properties = {
    item: { attribute: false },
    settings: { attribute: false },
    label: {},
    readonly: { type: Boolean },
  };

  #item;

  constructor() {
    super();

    this.consumeContext(MEGANAV_ITEM_CONTEXT, (context) => (this.#item = context));
  }

  render() {
    return html`
      <div id="heading">
        <strong>${this.settings?.heading || this.label}</strong>
        <small>${this.item?.children.length ?? 0} links</small>
      </div>

      <meganav-tree></meganav-tree>

      ${
        this.readonly
          ? null
          : html`<uui-button look="placeholder" label="Add link" @click=${() => this.#item?.add()}></uui-button>`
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
      background: var(--uui-color-surface-alt);
      border-radius: var(--uui-border-radius);
      display: flex;
      flex-direction: column;
      padding: var(--uui-size-space-3) var(--uui-size-space-4);
    }

    uui-button[look="placeholder"] {
      width: 100%;
    }
  `;
}

customElements.define("my-nav-column-view", MyNavColumnViewElement);
