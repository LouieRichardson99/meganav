import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { css, html, repeat } from "@umbraco-cms/backoffice/external/lit";
import { MEGANAV_EDITOR_CONTEXT, MEGANAV_ITEM_CONTEXT } from "@umbraco-community/meganav";

// A column shows its heading setting, with its links below it rendered by the view itself.
export default class MyNavColumnViewElement extends UmbLitElement {
  static properties = {
    item: { attribute: false },
    settings: { attribute: false },
    label: {},
    readonly: { type: Boolean },
  };

  #item;

  #editor;

  constructor() {
    super();

    this.consumeContext(MEGANAV_ITEM_CONTEXT, (context) => (this.#item = context));
    this.consumeContext(MEGANAV_EDITOR_CONTEXT, (context) => (this.#editor = context));
  }

  #renderLink(link) {
    const hidden = link.visible === false;
    const label = this.#editor?.getName(link) || "Untitled";

    return html`
      <li class=${hidden ? "hidden" : ""}>
        <uui-button
          class="link"
          compact
          label=${label}
          ?disabled=${this.readonly}
          @click=${() => this.#editor?.editLink(link.id)}
        >
          <umb-icon name=${this.#editor?.getIcon(link) ?? "icon-link"}></umb-icon>
          <span>${label}</span>
          <small>${link.url ?? ""}</small>
        </uui-button>

        ${
          this.readonly
            ? null
            : html`
                <uui-button
                  compact
                  label=${hidden ? "Show" : "Hide"}
                  @click=${() => this.#editor?.toggleVisibility(link.id)}
                >
                  <uui-icon name="icon-eye"></uui-icon>
                </uui-button>

                <uui-button compact label="Remove" @click=${() => this.#editor?.remove(link.id)}>
                  <uui-icon name="icon-trash"></uui-icon>
                </uui-button>
              `
        }
      </li>
    `;
  }

  render() {
    return html`
      <div id="heading">
        <strong>${this.settings?.heading || this.label}</strong>
        <small>${this.item?.children.length ?? 0} links</small>
      </div>

      <ul>
        ${repeat(
          this.item?.children ?? [],
          (link) => link.id,
          (link) => this.#renderLink(link),
        )}
      </ul>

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

    ul {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: var(--uui-size-space-1);
      margin: 0;
      padding: 0;
    }

    li {
      display: flex;
      align-items: center;
    }

    li.hidden {
      opacity: 0.5;
    }

    .link {
      --uui-button-content-align: left;

      flex: 1 1 auto;
      min-width: 0;
    }

    .link span {
      margin: 0 var(--uui-size-space-2);
    }

    .link small {
      color: var(--uui-color-text-alt);
    }

    uui-button[look="placeholder"] {
      width: 100%;
    }
  `;
}

customElements.define("my-nav-column-view", MyNavColumnViewElement);
