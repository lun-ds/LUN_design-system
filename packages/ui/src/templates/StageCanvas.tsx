import type { ReactNode } from 'react';

/** The content fills the Stage and its tools float on it; `foot` is one line under it (video, a plan). */
export function StageCanvas({
  label,
  children,
  foot,
}: {
  label: string;
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <div className="stage-canvas-view">
      <section className="stage-canvas" aria-label={label}>
        {children}
      </section>
      {foot && <p className="stage-note">{foot}</p>}
    </div>
  );
}
