import type { PeekSlots } from './PeekFrame';

/**
 * How an empty Peek (no section icon, action, commit or remove) looks. One switch for the whole product (LUN-17.9, A45); all three
 * values are allowed and the gallery shows each.
 * - `wide`: it gives its width to the Stage and the Workspace, which grow wider. The default.
 * - `card`: it keeps its white card.
 * - `quiet`: it keeps its place and draws no surface.
 */
export type PeekEmpty = 'card' | 'quiet' | 'wide';
export const PEEK_EMPTY_DEFAULT: PeekEmpty = 'wide';

export const peekIsEmpty = (sectionCount: number, slots: PeekSlots): boolean =>
  sectionCount === 0 && slots.actions.length === 0 && !slots.commit && !slots.remove;
