import type { ReactNode } from 'react';
import { StageSplit, type StageRatio } from './StageSplit';

/** A picture of the effect on the left, the options on the right (A42). Acceptance belongs to the shell's Peek (A42). */
export function StagePreview({
  kind,
  preview,
  previewLabel,
  options,
  optionsLabel,
  ratio,
}: {
  kind: string;
  preview: ReactNode;
  previewLabel: string;
  options: ReactNode;
  optionsLabel?: string;
  ratio?: StageRatio;
}) {
  return (
    <StageSplit
      kind={kind}
      ratio={ratio}
      main={
        <div className="stage-preview" role="group" aria-label={previewLabel}>
          {preview}
        </div>
      }
      side={options}
      sideLabel={optionsLabel ?? previewLabel}
    />
  );
}
