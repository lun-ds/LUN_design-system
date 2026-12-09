import { useState } from 'react';
import { Button, IconButton, StageTile, StageTiles } from '@lun-ds/ui';
import { Choice } from './lab-bench';
import { WidgetDataDemo } from './widget-data-pages';
import { ScreenEditDemo, WidgetDemo } from './widget-pages';

/*
 * The widgets in the Lab (owner 2026-12-06): the grid, the screen with its list and the tiles that show a screen, as the
 * package draws them since the owner's approval the same day. Lab only.
 */

const PARTS = [
  ['grid', 'Grid'],
  ['screen', 'Screen and list'],
  ['tiles', 'Tiles'],
  ['data', 'Data views'],
] as const;

export function WidgetsBench() {
  const [part, setPart] = useState('grid');
  const [seed, setSeed] = useState(0);
  const tools = (
    <>
      <IconButton icon="pencil" label="Edit" />
      <IconButton icon="upload" label="Share" />
    </>
  );
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Widgets
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Widgets">
              <Choice label="Part" options={PARTS} value={part} onChange={setPart} />
              {part === 'data' && (
                <Button onPress={() => setSeed(seed + 1)}>Change the data</Button>
              )}
            </div>
          </div>
          <p>
            Grid: point at a widget, press it, drag it, drag its corner. Screen: point at and press
            a row of the list. The size is in the Lab’s header.
          </p>
        </div>
      </div>
      <div className="lab-ov-stage" key={part}>
        <h1 className="ui-visually-hidden">Widgets</h1>
        {part === 'grid' && (
          <>
            <WidgetDemo />
            <WidgetDemo readOnly />
          </>
        )}
        {part === 'screen' && <ScreenEditDemo />}
        {part === 'data' && <WidgetDataDemo seed={seed} />}
        {part === 'tiles' && (
          <StageTiles>
            <StageTile
              title="Test bench"
              mark="editable"
              tools={tools}
              preview={<WidgetDemo readOnly />}
            />
            <StageTile
              title="Valve panel"
              help="Brought by a package"
              preview={<WidgetDemo readOnly />}
            />
          </StageTiles>
        )}
      </div>
    </div>
  );
}
