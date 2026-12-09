/**
 * The size a user gave a pane, per kind of surface ("settings-preview", "inspector-width"). It lasts for the session.
 * A product that stores it per user changes only this file.
 */
const sizes = new Map<string, number>();

export const paneSizes = {
  get: (kind: string): number | null => sizes.get(kind) ?? null,
  set: (kind: string, size: number | null) => {
    if (size === null) sizes.delete(kind);
    else sizes.set(kind, size);
  },
};
