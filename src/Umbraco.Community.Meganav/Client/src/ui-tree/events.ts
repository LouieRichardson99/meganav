const options: EventInit = {
  bubbles: true,
  composed: true,
};

export class UiTreeChangeEvent<T> extends Event {
  static readonly TYPE = "ui-tree-change";

  constructor(public readonly items: Array<T>) {
    super(UiTreeChangeEvent.TYPE);
  }
}

export class UiTreeInsertEvent extends Event {
  static readonly TYPE = "ui-tree-insert";

  constructor(
    public readonly parentId: string | null,
    public readonly index: number,
  ) {
    super(UiTreeInsertEvent.TYPE, options);
  }
}

export class UiTreeLevelChangeEvent<T> extends Event {
  static readonly TYPE = "ui-tree-level-change";

  constructor(
    public readonly parentId: string | null,
    public readonly children: Array<T>,
  ) {
    super(UiTreeLevelChangeEvent.TYPE, options);
  }
}

export class UiTreeToggleEvent extends Event {
  static readonly TYPE = "ui-tree-toggle";

  constructor(public readonly id: string) {
    super(UiTreeToggleEvent.TYPE, options);
  }
}

export class UiTreeGrabEvent extends Event {
  static readonly TYPE = "ui-tree-grab";

  constructor(public readonly id: string) {
    super(UiTreeGrabEvent.TYPE, options);
  }
}

export class UiTreeHandleFocusEvent extends Event {
  static readonly TYPE = "ui-tree-handle-focus";

  constructor(
    public readonly id: string,
    public readonly focused: boolean,
  ) {
    super(UiTreeHandleFocusEvent.TYPE, options);
  }
}
