/** The arithmetic of a splitter, apart from the DOM so that it can be tested. */
export type Orientation = 'vertical' | 'horizontal';

export function clampSize(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * What a key does to the size of the pane that follows the handle (`reverse`) or precedes it. A vertical bar (columns) answers
 * the horizontal arrows and a horizontal bar (rows) the vertical ones; an arrow moves the bar the way it points.
 */
export function keySize(
  key: string,
  orientation: Orientation,
  reverse: boolean,
  value: number,
  min: number,
  max: number,
  step: number,
): number | null {
  if (key === 'Home') return min;
  if (key === 'End') return max;
  const toward =
    orientation === 'vertical'
      ? { ArrowRight: 1, ArrowLeft: -1 }[key as 'ArrowRight']
      : { ArrowDown: 1, ArrowUp: -1 }[key as 'ArrowDown'];
  if (toward === undefined) return null;
  return clampSize(value + toward * step * (reverse ? -1 : 1), min, max);
}

/** The size after the pointer moved `delta` pixels along the bar's axis from where the drag began. */
export function dragSize(
  start: number,
  delta: number,
  reverse: boolean,
  min: number,
  max: number,
): number {
  return clampSize(start + (reverse ? -delta : delta), min, max);
}
