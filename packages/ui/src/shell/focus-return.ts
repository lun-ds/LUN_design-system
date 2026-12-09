/** The remembered element if it still takes focus; otherwise the fallback. */
export function returnTarget<T>(
  remembered: T | null,
  usable: (element: T) => boolean,
  fallback: T | null,
): T | null {
  return remembered && usable(remembered) ? remembered : fallback;
}

/** What each layer opened from, last in first out; an empty stack answers with the fallback. */
export class ReturnStack<T> {
  private readonly items: (T | null)[] = [];
  remember(element: T | null) {
    this.items.push(element);
  }
  recall(fallback: T | null): T | null {
    return this.items.pop() ?? fallback;
  }
  clear() {
    this.items.length = 0;
  }
  get size() {
    return this.items.length;
  }
}

/** True for an element that is in the document and neither inert nor hidden. */
export function takesFocus(element: HTMLElement): boolean {
  return element.isConnected && !element.closest('[inert], [hidden]');
}

/** Moves focus after React has committed. */
export function focusAfterCommit(element: HTMLElement | null) {
  requestAnimationFrame(() => element?.focus({ preventScroll: true }));
}
