import { useEffect, useLayoutEffect, useState } from 'react';
export type Density = 'extra_small' | 'small' | 'medium' | 'large' | 'auto';

export type DensityStep = 'xs' | 's' | 'm' | 'l';
const FIXED = { extra_small: 'xs', small: 's', medium: 'm', large: 'l' } as const;
/** A35: the window width from which Auto takes each step, largest first. */
const AUTO: readonly (readonly [number, DensityStep])[] = [
  [2560, 'l'],
  [1920, 'm'],
  [1100, 's'],
];

export function resolveDensity(mode: Density, width: number): DensityStep {
  if (mode !== 'auto') return FIXED[mode];
  return AUTO.find(([from]) => width >= from)?.[1] ?? 'xs';
}

/** The step lives on <html>, so Dialogs and Toasts outside the shell follow it. */
export function useDensity(mode: Density) {
  useLayoutEffect(() => {
    const apply = () => {
      document.documentElement.dataset.density = resolveDensity(mode, window.innerWidth);
    };
    apply();
    if (mode !== 'auto') return;
    const thresholds = AUTO.map(([from]) => window.matchMedia(`(min-width: ${from}px)`));
    thresholds.forEach((query) => query.addEventListener('change', apply));
    return () => thresholds.forEach((query) => query.removeEventListener('change', apply));
  }, [mode]);
}

/** The step that `mode` gives at the current window width, kept current while the window is resized. For a picture of the size, never to set it. */
export function useResolvedDensity(mode: Density): DensityStep {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    if (mode !== 'auto') return;
    const update = () => setWidth(window.innerWidth);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [mode]);
  return resolveDensity(mode, width);
}
