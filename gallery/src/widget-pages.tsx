import { useState } from 'react';
import {
  StageTile,
  StageTiles,
  Widget,
  WidgetGrid,
  WidgetList,
  WidgetPicker,
  freePlace,
  WidgetPlot,
  WidgetState,
  WidgetText,
  WidgetValue,
  type WidgetGridItem,
} from '@lun-ds/ui';

// widgets on a grid. The page keeps the layout, as a product would.
const start: WidgetGridItem[] = [
  { id: 'pressure', x: 0, y: 0, w: 3, h: 1 },
  { id: 'valve', x: 3, y: 0, w: 3, h: 1 },
  { id: 'trend', x: 6, y: 0, w: 6, h: 2 },
  { id: 'note', x: 0, y: 1, w: 6, h: 1 },
  { id: 'events', x: 0, y: 2, w: 6, h: 2 },
];
const titles: Record<string, string> = {
  pressure: 'Pressure',
  valve: 'Valve 1',
  trend: 'Pressure, last minute',
  note: 'Note',
  events: 'Events',
  steps: 'Valve 1, last minute',
};
const trend = [1.1, 1.3, 1.2, 1.6, 1.8, 1.7, 2.1, 2.0, 2.3, 2.2, 2.4];
// A state over time holds until it changes: a stepped line (`step`, LUN-11.71).
const held = [0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1];

function content(id: string) {
  if (id === 'pressure')
    return (
      <Widget title={titles[id]}>
        <WidgetValue value="2.4" unit="bar" />
      </Widget>
    );
  if (id === 'valve')
    return (
      <Widget title={titles[id]} state="stale" stateLabel="12 s old">
        <WidgetState label="Open" tone="success" />
      </Widget>
    );
  if (id === 'trend')
    return (
      <Widget title={titles[id]}>
        <WidgetPlot points={trend} label="Pressure rising from 1.1 to 2.4 bar" />
      </Widget>
    );
  if (id === 'steps')
    return (
      <Widget title={titles[id]}>
        <WidgetPlot step points={held} label="Valve 1 opened twice in the last minute" />
      </Widget>
    );
  if (id === 'note')
    return (
      <Widget title={titles[id]}>
        <WidgetText>Hold the pressure under 3 bar during the test.</WidgetText>
      </Widget>
    );
  return (
    <Widget title={titles[id]} state="missing" stateLabel="no data">
      <WidgetList rows={[]} empty="No events yet" />
    </Widget>
  );
}

export function WidgetDemo({ readOnly = false }: { readOnly?: boolean }) {
  const [items, setItems] = useState(start);
  const [selected, setSelected] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  return (
    <div className="widget-demo">
      <WidgetGrid
        label={readOnly ? 'Screen, read only' : 'Screen'}
        items={items}
        itemLabel={(item) => titles[item.id]}
        renderItem={(item) => content(item.id)}
        selected={selected}
        onSelect={setSelected}
        onLayout={(next) => {
          setItems(next);
          setMoves((count) => count + 1);
        }}
        readOnly={readOnly}
      />
      <p className="widget-demo-state" data-moves={moves} data-selected={selected ?? ''}>
        {moves} layout changes reported
      </p>
    </div>
  );
}

/** A state over time on a screen of its own: the stepped line (`step`). */
export function WidgetStepDemo() {
  return (
    <WidgetGrid
      label="Screen with a stepped line"
      items={[{ id: 'steps', x: 0, y: 0, w: 6, h: 2 }]}
      itemLabel={(item) => titles[item.id]}
      renderItem={(item) => content(item.id)}
      onLayout={() => {}}
      readOnly
    />
  );
}

export function WidgetTilesDemo() {
  return (
    <StageTiles>
      <StageTile title="Test bench" mark="editable" preview={<WidgetDemo readOnly />} />
      <StageTile
        title="Valve panel"
        help="Brought by a package"
        preview={<WidgetDemo readOnly />}
      />
    </StageTiles>
  );
}

// editing a screen in its proportion: dots at the cell corners, widgets dragged in from the picker.
const kinds: Record<string, { w: number; h: number; title: string }> = {
  value: { w: 3, h: 2, title: 'Value' },
  line: { w: 6, h: 3, title: 'Line over time' },
};
export function ScreenEditDemo() {
  const [items, setItems] = useState<WidgetGridItem[]>([{ id: 'w1', x: 0, y: 0, w: 3, h: 2 }]);
  const [names, setNames] = useState<Record<string, string>>({ w1: 'Value' });
  const add = (kind: string, at?: { x: number; y: number }) => {
    const size = kinds[kind]!;
    const place = at ?? freePlace(items, size.w, size.h, 12);
    const id = `w${items.length + 1}`;
    const next = { id, x: Math.min(place.x, 12 - size.w), y: place.y, w: size.w, h: size.h };
    if (items.some((item) => overlapsItem(item, next)) || next.y + next.h > 7) return;
    setItems([...items, next]);
    setNames({ ...names, [id]: size.title });
  };
  return (
    <div className="screen-edit-demo">
      <WidgetGrid
        label="Screen, 16 to 9"
        items={items}
        ratio={[16, 9]}
        dots
        itemLabel={(item) => names[item.id] ?? item.id}
        renderItem={(item) => (
          <Widget title={names[item.id] ?? item.id}>
            <WidgetValue value="2.4" unit="bar" />
          </Widget>
        )}
        onLayout={setItems}
        onDropItem={(kind, cell) => add(kind, cell)}
      />
      <WidgetPicker
        label="Widgets"
        items={Object.entries(kinds).map(([id, kind]) => ({
          id,
          label: kind.title,
          help: `${kind.w} by ${kind.h} cells`,
          preview: (
            <Widget title={kind.title}>
              <WidgetValue value="2.4" unit="bar" />
            </Widget>
          ),
        }))}
        onPick={(id) => add(id)}
      />
      <p className="widget-demo-state" data-count={items.length}>
        {items.length} widgets
      </p>
    </div>
  );
}
const overlapsItem = (a: WidgetGridItem, b: WidgetGridItem) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
