/**
 * A time token of an element, in ms; NaN without a value. A stylesheet gives it in milliseconds or in seconds: the built one
 * says `.3s` where the source says `300ms`.
 */
export function duration(element: Element, name: string): number {
  const text = getComputedStyle(element).getPropertyValue(name).trim();
  return parseFloat(text) * (text.endsWith('ms') ? 1 : 1000);
}

let dwell: number | undefined;

/**
 * The wait before the tooltip of an icon button shows under a resting pointer: the dwell of every part of the shell (LUN-12.24),
 * 300 ms without a value. Read once, because a page holds many icon buttons and the token is the same for all.
 */
export function tooltipDelay(): number {
  if (dwell !== undefined) return dwell;
  if (typeof document === 'undefined') return 300;
  const value = duration(document.documentElement, '--dur-dwell');
  // Without a value the stylesheet may still be on its way: it is asked again.
  if (Number.isNaN(value)) return 300;
  return (dwell = value);
}
