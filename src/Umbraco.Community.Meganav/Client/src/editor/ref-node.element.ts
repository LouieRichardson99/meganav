import { css, customElement } from "@umbraco-cms/backoffice/external/lit";
import { UUIRefNodeElement } from "@umbraco-cms/backoffice/external/uui";

// Puts the tags straight after the name and URL, which are cut short so the tags and actions always fit.
@customElement("meganav-ref-node")
export class MeganavRefNodeElement extends UUIRefNodeElement {
  static override styles = [
    ...UUIRefNodeElement.styles,
    css`
      :host {
        min-width: 0;
      }

      #open-part {
        flex: 0 1 auto;
        width: auto;
        min-width: 0;
      }

      #content {
        width: auto;
        min-width: 0;
      }

      #info {
        min-width: 0;
        max-width: none;
      }

      #name {
        overflow: hidden;
        max-width: 100%;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      #tag-container {
        flex-shrink: 0;
      }

      #actions-container {
        flex-shrink: 0;
        margin-left: auto;
      }
    `,
  ];
}

export default MeganavRefNodeElement;

declare global {
  interface HTMLElementTagNameMap {
    "meganav-ref-node": MeganavRefNodeElement;
  }
}
