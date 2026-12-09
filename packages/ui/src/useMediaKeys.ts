import { useEffect, useRef, type KeyboardEvent } from 'react';

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Where a key belongs to the element itself: typing, a control with keys of its own, an open layer. */
const OWN_KEYS =
  'input, textarea, select, [contenteditable="true"], [role="slider"], [role="separator"], [role="listbox"], [role="menu"], [role="dialog"], [role="grid"]';

/**
 * The keys of a media Workspace (VW2): Space plays and pauses, Left and Right move the time by 5 s (Shift: one frame), Home and End go to
 * the ends, Up and Down go to the previous and next clip start of the active track, N adds a clip, S splits at the playhead, Delete and
 * Backspace remove the chosen clip. Comma and full stop step one frame; with `onMarkIn` and `onMarkOut`, I and O set In and Out (VW10).
 *
 * Without `workspace`, put the returned handler on the element that holds the Workspace; it ignores keys from fields, buttons and
 * sliders. With `workspace` the keys belong to the Workspace, not to the element that has focus, as in editing programs (owner,
 * 2026-11-27): they work wherever the pointer left focus and step aside for typing, controls with keys of their own, an open Dialog or
 * Stage, and a button the keyboard reached (Space and Enter press it). The hook listens on the document; the handler is not needed.
 */
export function useMediaKeys({
  time,
  duration,
  fps,
  playing,
  onPlaying,
  onSeek,
  starts,
  onAdd,
  onSplit,
  onRemove,
  onMarkIn,
  onMarkOut,
  workspace = false,
}: {
  time: number;
  duration: number;
  fps: number;
  playing: boolean;
  onPlaying: (playing: boolean) => void;
  onSeek: (time: number) => void;
  /** The starts of the clips of the active track, in order. */
  starts: readonly number[];
  onAdd: () => void;
  onSplit: () => void;
  onRemove: () => void;
  /** VW10: I and O set In and Out at the playhead. */
  onMarkIn?: () => void;
  onMarkOut?: () => void;
  /** The keys belong to the whole Workspace instead of the element the handler is put on. */
  workspace?: boolean;
}) {
  /** Runs the key's command; true when the key is one of the Workspace's. */
  const run = (key: string, shift: boolean) => {
    const by = shift ? 1 / fps : 5;
    const jump: Record<string, () => void> = {
      ' ': () => onPlaying(!playing),
      ArrowLeft: () => onSeek(clamp(time - by, 0, duration)),
      ArrowRight: () => onSeek(clamp(time + by, 0, duration)),
      Home: () => onSeek(0),
      End: () => onSeek(duration),
      ArrowDown: () => {
        const next = starts.find((start) => start > time);
        if (next !== undefined) onSeek(next);
      },
      ArrowUp: () => {
        const earlier = starts.filter((start) => start < time - 0.05).at(-1);
        if (earlier !== undefined) onSeek(earlier);
      },
      ',': () => onSeek(clamp(time - 1 / fps, 0, duration)),
      '.': () => onSeek(clamp(time + 1 / fps, 0, duration)),
      n: onAdd,
      s: onSplit,
      ...(onMarkIn ? { i: onMarkIn } : {}),
      ...(onMarkOut ? { o: onMarkOut } : {}),
      Delete: onRemove,
      Backspace: onRemove,
    };
    const command = jump[key];
    if (!command) return false;
    command();
    return true;
  };
  const latest = useRef(run);
  latest.current = run;

  useEffect(() => {
    if (!workspace) return;
    const listen = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : document.body;
      if (target.closest(OWN_KEYS)) return;
      if (document.querySelector('.shell-stage:not([hidden]), [role="dialog"]')) return;
      // A button the keyboard reached keeps Space and Enter; one the pointer pressed has no claim on them (ShellFrame marks it).
      const keyboard = document.documentElement.dataset.focusModality !== 'pointer';
      if (
        target.closest('button, a, [role="button"]') &&
        keyboard &&
        [' ', 'Enter'].includes(event.key)
      )
        return;
      if (latest.current(event.key, event.shiftKey)) event.preventDefault();
    };
    document.addEventListener('keydown', listen);
    return () => document.removeEventListener('keydown', listen);
  }, [workspace]);

  return (event: KeyboardEvent<HTMLElement>) => {
    if (workspace) return;
    if ((event.target as HTMLElement).closest('input, textarea, button, [role="slider"]')) return;
    if (run(event.key, event.shiftKey)) event.preventDefault();
  };
}
