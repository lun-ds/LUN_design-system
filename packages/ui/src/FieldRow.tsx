import type { ReactNode } from 'react';

/**
 * Fields beside each other in one row, a block of the form (alpha, LUN-11.114): two numbers that belong together (a width and a
 * height, an aspect ratio), a from and a to. They are as wide as each other and `--control-between` apart, as buttons are; the
 * container brings the distance (LUN-11.79). `label` names the pair for a screen reader.
 * @alpha
 */
export function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ui-field-row" role="group" aria-label={label}>
      {children}
    </div>
  );
}
