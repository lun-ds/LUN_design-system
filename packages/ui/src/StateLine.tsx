import type { ReactNode } from 'react';

/**
 * A state as the 2 px progress line of LUN-12.22, standing up at the start of what it describes (LUN-12.32, WS2): `open` is the track's
 * own colour, `done` and `checked` the progress colours. With `children` it is the short line before a word or a count. With `standing`
 * and no children it is the line along an entry's left edge, as high as its parent; `open` draws nothing then. The line itself is
 * hidden from a screen reader: the word, or the caller's accessible name, carries the meaning. Never an underline.
 */
export function StateLine({
  state,
  children,
  standing = false,
}: {
  state: 'open' | 'done' | 'checked';
  children?: ReactNode;
  standing?: boolean;
}) {
  if (standing && children === undefined)
    return <i className="ui-state-line" data-mark={state} data-standing="" aria-hidden="true" />;
  return (
    <span className="ui-state-line" data-mark={state}>
      {children}
    </span>
  );
}
