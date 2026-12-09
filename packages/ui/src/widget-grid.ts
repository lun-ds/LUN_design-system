/**
 * the grid of widgets (WG2, LUN-11.72) as pure functions, so that moving, resizing and the refusal of an overlap can be
 * tested without a page. Positions and sizes are whole cells; `x` counts columns from the left, `y` rows from the top.
 */
export type WidgetGridItem = { id: string; x: number; y: number; w: number; h: number };

/** Two items share at least one cell. */
export const overlaps = (a: WidgetGridItem, b: WidgetGridItem) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** An item kept inside the columns: at least one cell, never wider than the grid, never left of it or above it. */
export function clampItem(item: WidgetGridItem, columns: number): WidgetGridItem {
  const w = Math.max(1, Math.min(columns, Math.round(item.w)));
  const h = Math.max(1, Math.round(item.h));
  return {
    ...item,
    w,
    h,
    x: Math.max(0, Math.min(columns - w, Math.round(item.x))),
    y: Math.max(0, Math.round(item.y)),
  };
}

/**
 * The items with one of them at its new place and size, or `null` when that place would overlap another item: a refused move
 * leaves the item where it was. An unknown id is refused too.
 */
export function placeItem(
  items: readonly WidgetGridItem[],
  id: string,
  next: Partial<Omit<WidgetGridItem, 'id'>>,
  columns: number,
): WidgetGridItem[] | null {
  const current = items.find((item) => item.id === id);
  if (!current) return null;
  const moved = clampItem({ ...current, ...next, id }, columns);
  if (items.some((item) => item.id !== id && overlaps(item, moved))) return null;
  return items.map((item) => (item.id === id ? moved : item));
}

/** The arrow keys: a move by one cell, or with `resize` a change of size by one cell. Unknown keys give `null`. */
export function keyStep(
  key: string,
  resize: boolean,
): Partial<Record<'dx' | 'dy' | 'dw' | 'dh', number>> | null {
  const step = (
    {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    } as Record<string, [number, number]>
  )[key];
  if (!step) return null;
  return resize ? { dw: step[0], dh: step[1] } : { dx: step[0], dy: step[1] };
}

/** The first free place for a new item of the given size: row by row, left to right. */
export function freePlace(
  items: readonly WidgetGridItem[],
  w: number,
  h: number,
  columns: number,
): { x: number; y: number } {
  const width = Math.max(1, Math.min(columns, w));
  for (let y = 0; ; y++)
    for (let x = 0; x + width <= columns; x++)
      if (!items.some((item) => overlaps(item, { id: '', x, y, w: width, h: Math.max(1, h) })))
        return { x, y };
}

/** How many rows the items take: the grid is as tall as its lowest item. */
export const gridRows = (items: readonly WidgetGridItem[]) =>
  items.reduce((rows, item) => Math.max(rows, item.y + item.h), 0);
