type Callback<T = unknown> = (data: T) => void;
type Registered = { callback: Callback<never>; listener: EventListener; capture: boolean };

export default class EventBus {
  static listeners: Record<string, Registered[]> = {};

  private static add<T>(event: string, callback: Callback<T>, once: boolean, capture: boolean) {
    const listener: EventListener = (e) => {
      callback((e as CustomEvent<T>).detail);
      if (once) this.off(event, listener);
    };
    document.addEventListener(event, listener, capture);
    const entry = { callback: callback as Callback<never>, listener, capture };
    const list = (this.listeners[event] ??= []);
    if (capture) list.unshift(entry);
    else list.push(entry);
  }

  static on<T>(event: string, callback: Callback<T>) {
    this.add(event, callback, false, false);
  }

  static once<T>(event: string, callback: Callback<T>) {
    this.add(event, callback, true, false);
  }

  static prepend<T>(event: string, callback: Callback<T>) {
    this.add(event, callback, false, true);
  }

  static prependOnce<T>(event: string, callback: Callback<T>) {
    this.add(event, callback, true, true);
  }

  static emit(event: string, data?: unknown) {
    document.dispatchEvent(new CustomEvent(event, { detail: data }));
  }

  static off<T>(event: string, callback: Callback<T> | EventListener) {
    const list = this.listeners[event];
    if (!list) {
      document.removeEventListener(event, callback as EventListener);
      return;
    }

    this.listeners[event] = list.filter(({ callback: registered, listener, capture }) => {
      if (registered !== callback && listener !== callback) return true;
      document.removeEventListener(event, listener, capture);
      return false;
    });
  }

  static getListeners(event: string) {
    return this.listeners[event] ?? [];
  }

  static eventNames() {
    return Object.keys(this.listeners);
  }

  static removeAllListeners() {
    for (const [event, list] of Object.entries(this.listeners)) {
      for (const { listener, capture } of list)
        document.removeEventListener(event, listener, capture);
    }
    this.listeners = {};
  }
}
