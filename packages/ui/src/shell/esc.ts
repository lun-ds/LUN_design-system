import { useEffect, useMemo } from 'react';
import { useShellDialogs } from './DialogHost';

export type EscLayer = { priority: number; active: () => boolean; dismiss: () => void };

/** The Esc order, top first: a Dialog, the Anchor's search, the Inspector, the topmost Stage (LUN-12.9, LUN-17.6). */
export const ESC = { dialog: 100, search: 80, inspector: 60, stage: 40 } as const;

/** The active layer with the highest priority, or none. */
export function topEscLayer(layers: readonly EscLayer[]): EscLayer | undefined {
  return layers
    .filter((candidate) => candidate.active())
    .sort((a, b) => b.priority - a.priority)[0];
}

/** One window-owned stack. Aria popovers that consumed Escape keep their own focus return. */
export function useEscStack(layers: readonly EscLayer[]) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      const layer = topEscLayer(layers);
      if (!layer) return;
      event.preventDefault();
      layer.dismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [layers]);
}

type Dismissable = { active: () => boolean; dismiss: () => void };

/**
 * The shell's Esc order in one call. A Dialog the `DialogHost` shows is the top layer without being named; the product names the
 * rest. The Stage's `dismiss` is the same as the Rail's second item (Back, or Close), so Esc and the Rail never differ.
 */
export function useShellEsc({
  search,
  inspector,
  stage,
}: {
  search?: Dismissable;
  inspector?: Dismissable;
  stage?: Dismissable;
}) {
  const dialogs = useShellDialogs();
  const layers = useMemo(
    (): EscLayer[] => [
      ...(dialogs
        ? [{ priority: ESC.dialog, active: () => dialogs.open, dismiss: dialogs.cancel }]
        : []),
      ...(search ? [{ priority: ESC.search, ...search }] : []),
      ...(inspector ? [{ priority: ESC.inspector, ...inspector }] : []),
      ...(stage ? [{ priority: ESC.stage, ...stage }] : []),
    ],
    [dialogs, search, inspector, stage],
  );
  useEscStack(layers);
}
