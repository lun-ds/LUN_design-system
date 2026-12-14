import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ShellDemo, type Scenario } from './shell-demo';
import { SIZES } from './manifest';
import './theme';

/** One shell, full window, for the iframes of the shell pages and for the keyboard tests (`/shell.html?scenario=…&size=…`). */
export const SCENARIOS: Record<string, Scenario> = {
  'workspace-closed': { mode: 'peek' },
  'workspace-peek-open': { mode: 'peek', open: true },
  'workspace-fixed': { mode: 'fixed' },
  'stage-over-workspace': { stages: ['settings', 'account'] },
  'stage-alone': { stages: ['export'] },
  'stage-export': { stages: ['settings', 'export'] },
  'stage-mandatory': { stages: ['export'], mandatory: true },
  'empty-card': { bare: true, empty: 'card' },
  'empty-quiet': { bare: true, empty: 'quiet' },
  'empty-wide': { bare: true, empty: 'wide' },
  'dialog-stop': { stop: true },
  interactive: { mode: 'peek' },
};
const params = new URLSearchParams(location.search);
const size = params.get('size') ?? 's';
document.documentElement.dataset.density = (SIZES as readonly string[]).includes(size) ? size : 's';
const scenario = SCENARIOS[params.get('scenario') ?? 'interactive'] ?? SCENARIOS.interactive;
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ShellDemo scenario={scenario} />
  </StrictMode>,
);
