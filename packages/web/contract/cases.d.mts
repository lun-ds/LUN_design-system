import type { createElement, ReactElement } from 'react';

/** The React element that produces each fixture, by fixture name (`button.primary`, `header.light`). */
export function cases(
  h: typeof createElement,
  web: Record<string, unknown>,
): Record<string, () => ReactElement>;
