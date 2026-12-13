import { useState } from 'react';
import { Choice } from './lab-bench';
import { DocumentWorkspace } from './lab-document';

const STYLE = [
  ['flow', 'As the chat'],
  ['cards', 'Cards (today)'],
] as const;

/** The comments of the Write view in two drawings, to compare them where they are used. */
export function CommentsLab() {
  const [style, setStyle] = useState('flow');
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Comments
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Comments">
              <Choice label="Drawn" options={STYLE} value={style} onChange={setStyle} />
            </div>
          </div>
          <p>
            A proposal: the conversation of a chat, drawn for comments. Press a comment to open its
            thread. Both drawings hold the same threads, so what is written stays on switching.
          </p>
        </div>
      </div>
      <div className="lab-ask-frame">
        <DocumentWorkspace workspace="write" flow={style === 'flow'} />
      </div>
    </div>
  );
}
