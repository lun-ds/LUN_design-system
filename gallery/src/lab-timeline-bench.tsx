import { useState } from 'react';
import { Choice } from './lab-bench';

/*
 * The Timeline, the Player and the graph list in the Lab (owner, 2026-12-06): the video workspace and the graph's list as the package
 * draws them since the owner's approval the same day. Lab only.
 */

const PARTS = [
  ['video', 'Video: Player and Timeline'],
  ['list', 'Graph list'],
  ['graph', 'Graph canvas'],
] as const;

export function TimelineBench({ size }: { size: string }) {
  const [part, setPart] = useState('video');
  const src =
    part === 'video'
      ? `/video.html?size=${size}`
      : part === 'list'
        ? `/graph.html?size=${size}&view=list`
        : `/graph.html?size=${size}`;
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Timeline, Player, graph list
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Timeline">
              <Choice label="Part" options={PARTS} value={part} onChange={setPart} />
            </div>
          </div>
          <p>
            Video: point at a track name and a clip, press the position. The canvas of the graph
            stays as it is. The size is in the Lab’s header.
          </p>
        </div>
      </div>
      <div className="lab-frame-stage">
        <h1 className="ui-visually-hidden">Timeline</h1>
        <iframe
          key={`${part}-${size}`}
          title="Timeline"
          src={src}
          // The frame's own pickers are the Lab's here.
          onLoad={(event) => {
            const page = event.currentTarget.contentDocument;
            if (!page) return;
            page.head
              .appendChild(page.createElement('style'))
              .append('.video-bar,.graph-bar{display:none}');
          }}
        />
      </div>
    </div>
  );
}
