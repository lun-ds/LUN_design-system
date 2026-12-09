import { useState, type ReactNode } from 'react';
import { EmptyState, Stepper, WorkspacePath } from '@lun-ds/ui';
import { Choice } from './lab-bench';
import { SIZES } from './lab-buttons';

/*
 * Stepper, WorkspacePath and EmptyState in the Lab (owner 2026-12-05): decided here as a proposal beside the components of
 * that day, the package's since the owner's approval the same day; here at every size. Lab only.
 */

const PARTS = [
  ['all', 'All'],
  ['stepper', 'Stepper'],
  ['path', 'WorkspacePath'],
  ['empty', 'EmptyState'],
] as const;

const STEPS = [
  { id: 'source', label: 'Source' },
  { id: 'check', label: 'Check' },
  { id: 'export', label: 'Export' },
] as const;

const noop = () => {};

export function StepsBench() {
  const [part, setPart] = useState('all');
  const [current, setCurrent] = useState('check');
  const stepper = (orientation: 'horizontal' | 'vertical') => (
    <Stepper
      label="Export steps"
      steps={STEPS}
      current={current}
      onStep={setCurrent}
      orientation={orientation}
    />
  );
  const sections: [string, string, ReactNode][] = [
    ['stepper', 'Stepper, horizontal', stepper('horizontal')],
    ['stepper', 'Stepper, vertical', stepper('vertical')],
    [
      'path',
      'WorkspacePath',
      <WorkspacePath parts={['Projects', 'Atlas', 'Interview']} aside={<span>12 segments</span>} />,
    ],
    [
      'empty',
      'EmptyState',
      <EmptyState title="No projects yet" actionLabel="New project" onAction={noop}>
        Create one to start translating.
      </EmptyState>,
    ],
  ];
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Steps, path, empty
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div
              className="lab-control-group"
              role="group"
              aria-label="Steps, path and empty state"
            >
              <Choice label="Part" options={PARTS} value={part} onChange={setPart} />
              <Choice
                label="Current step"
                options={STEPS.map(({ id, label }) => [id, label] as const)}
                value={current}
                onChange={setCurrent}
              />
            </div>
          </div>
          <p>Point at and press a finished step; choose a later step to watch the line fill.</p>
        </div>
      </div>
      <div className="lab-ov-stage">
        <h1 className="ui-visually-hidden">Steps, path and empty state</h1>
        {sections
          .filter(([id]) => part === 'all' || part === id)
          .map(([id, label, specimen]) => (
            <section key={label} aria-label={label}>
              <h2 className="ui-heading">{label}</h2>
              <div className="lab-ov-row">
                {SIZES.map(([density, size]) => (
                  <div key={density} className="lab-ov-cell" data-density={density} data-part={id}>
                    <span className="lab-ov-caption">{size}</span>
                    <div className="lab-st-specimen">{specimen}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
      </div>
    </div>
  );
}
