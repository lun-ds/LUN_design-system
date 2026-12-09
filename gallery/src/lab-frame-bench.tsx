import { useRef, useState } from 'react';
import { Choice } from './lab-bench';

/*
 * The shell in the Lab (owner 2026-12-05): decided here as a proposal beside the shell of that day, the package's since the
 * owner's approval the same day; here as a whole window. The frame is `/shell.html`. Lab only.
 */

const SCENES = [
  ['workspace-peek-open', 'Inspector open'],
  ['stage-export', 'Branch open'],
  ['workspace-closed', 'Closed'],
  ['workspace-fixed', 'Inspector fixed'],
] as const;

export function FrameBench({ size }: { size: string }) {
  const [scene, setScene] = useState<string>('workspace-peek-open');
  const frame = useRef<HTMLIFrameElement>(null);
  // The Branch scene opens its Branch itself, once the frame has drawn its Rail.
  const open = () => {
    if (scene !== 'stage-export') return;
    let tries = 0;
    const press = () => {
      const items =
        frame.current?.contentDocument?.querySelectorAll<HTMLElement>('.shell-rail-item');
      const item = [...(items ?? [])].find((one) => one.textContent?.includes('Format'));
      if (item) item.click();
      else if (tries++ < 60) requestAnimationFrame(press);
    };
    press();
  };
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Shell
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Shell">
              <Choice label="Scene" options={SCENES} value={scene} onChange={setScene} />
            </div>
          </div>
          <p>
            Closed: rest the pointer on a Rail icon for its name tag. The size is in the Lab’s
            header.
          </p>
        </div>
      </div>
      <div className="lab-frame-stage">
        <h1 className="ui-visually-hidden">Shell</h1>
        <iframe
          ref={frame}
          key={`${scene}-${size}`}
          title="Shell"
          src={`/shell.html?scenario=${scene}&size=${size}`}
          onLoad={open}
        />
      </div>
    </div>
  );
}
