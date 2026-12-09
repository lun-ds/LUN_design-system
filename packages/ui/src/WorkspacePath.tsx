import type { ReactNode } from 'react';

/**
 * A Workspace has no title: it is the work itself, and a Stage is what has a title (LUN-12.19). What is open is said once, small, at the
 * top left: the way to it in the text colour, the last part at the strong weight (LUN-12.31, WS1, WP2). It is the Workspace's one
 * `h1`. `aside` stands on the same line at the right: one line that says what is shown (LUN-12.30), never a toolbar.
 */
export function WorkspacePath({
  parts,
  aside,
  float = false,
}: {
  parts: readonly string[];
  aside?: ReactNode;
  /** Over a canvas, the line lies on the work instead of taking room above it. */
  float?: boolean;
}) {
  return (
    <header className="ui-workspace-path" data-float={float || undefined}>
      <h1>
        {parts.map((part, index) => (
          <span
            key={`${index}-${part}`}
            aria-current={index === parts.length - 1 ? 'page' : undefined}
          >
            {part}
          </span>
        ))}
      </h1>
      {aside && <p>{aside}</p>}
    </header>
  );
}
