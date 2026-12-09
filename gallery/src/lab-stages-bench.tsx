import { useState } from 'react';
import { Choice } from './lab-bench';

/*
 * The Stage templates in the Lab (owner 2026-12-05): decided here as a proposal beside the templates of that day, the
 * package's since the owner's approval the same day; here as the layouts of `/stages.html` in the whole shell. Lab only.
 */

const LAYOUTS = [
  ['tiles', 'Tiles'],
  ['detail', 'Detail'],
  ['table', 'Table'],
  ['rows', 'Sections'],
  ['board', 'Board'],
  ['overview', 'Overview'],
  ['column', 'Single'],
  ['steps', 'Steps'],
  ['split', 'Split'],
  ['preview', 'Preview'],
  ['canvas', 'Canvas'],
  ['focus', 'Focus'],
] as const;

export function StagesBench({ size }: { size: string }) {
  const [layout, setLayout] = useState<string>('tiles');
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Stages
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Stages">
              <Choice label="Template" options={LAYOUTS} value={layout} onChange={setLayout} />
            </div>
          </div>
          <p>
            Table: point at a row and press it. Detail: choose a person. The size is in the Lab’s
            header.
          </p>
        </div>
      </div>
      <div className="lab-frame-stage">
        <h1 className="ui-visually-hidden">Stages</h1>
        <iframe
          key={`${layout}-${size}`}
          title="Stage"
          src={`/stages.html?layout=${layout}&size=${size}`}
          // The frame's own picker of layout and size is the Lab's here.
          onLoad={(event) => {
            const page = event.currentTarget.contentDocument;
            page?.head.appendChild(page.createElement('style')).append('.stages-bar{display:none}');
          }}
        />
      </div>
    </div>
  );
}
