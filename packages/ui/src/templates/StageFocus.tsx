import type { ReactNode } from 'react';

/** One message and one next step in the middle, at `--prompt-width` (empty, done, a question). */
export function StageFocus({ children }: { children: ReactNode }) {
  return <div className="stage-focus">{children}</div>;
}
