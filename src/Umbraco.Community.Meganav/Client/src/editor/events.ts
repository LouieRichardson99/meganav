export type MeganavItemAction = "editLink" | "remove";

export class MeganavItemEvent extends Event {
  static readonly TYPE = "meganav-item-action";

  constructor(
    public readonly action: MeganavItemAction,
    public readonly id: string,
  ) {
    super(MeganavItemEvent.TYPE, {
      bubbles: true,
      composed: true,
    });
  }
}
