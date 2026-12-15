/**
 * A time token of an element, in ms; NaN without a value. A stylesheet gives it in milliseconds or in seconds: the built one
 * says `.3s` where the source says `300ms`.
 */
export function duration(element: Element, name: string): number {
  const text = getComputedStyle(element).getPropertyValue(name).trim();
  return parseFloat(text) * (text.endsWith('ms') ? 1 : 1000);
}
