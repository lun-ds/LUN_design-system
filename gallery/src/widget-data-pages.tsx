import { useState } from 'react';
import {
  Widget,
  WidgetBars,
  WidgetClock,
  WidgetColumns,
  WidgetDistribution,
  WidgetGauge,
  WidgetGrid,
  WidgetHeat,
  WidgetScatter,
  WidgetShare,
  WidgetStack,
  WidgetTrend,
  WidgetWaffle,
  type WidgetGridItem,
} from '@lun-ds/ui';

// the data views of a widget. The page keeps the layout and makes the numbers, as a product would; `seed` gives a new
// set of numbers of the same shape, so that the change of data can be seen.
const vary = (base: readonly number[], seed: number, amount = 0.4) =>
  base.map((value, index) => {
    const wave = Math.sin(seed * 2.399 + index * 1.7) * 0.5 + 0.5;
    return seed === 0 ? value : Math.max(0, value * (1 + (wave - 0.5) * 2 * amount));
  });
const whole = (values: readonly number[]) => values.map(Math.round);
const tenth = (values: readonly number[]) => values.map((value) => Math.round(value * 10) / 10);

const PARTS = ['Pumps', 'Valves', 'Sensors', 'Other'];
const RANK = ['Line 3', 'Line 1', 'Line 4', 'Line 2', 'Line 5'];
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const LOAD = DAYS.map((_, day) =>
  Array.from({ length: 12 }, (_, block) => {
    const work =
      day < 5 ? Math.max(0, 4 - Math.abs(block - 6.5)) : Math.max(0, 1.5 - Math.abs(block - 7));
    return Math.min(4, Math.round(work + ((day * 7 + block * 3) % 3) * 0.4));
  }),
);
const LEVELS = ['none', 'low', 'medium', 'high', 'peak'] as const;
const HOURS = [1, 1, 1, 1, 2, 3, 6, 9, 12, 11, 10, 9, 8, 9, 11, 12, 10, 8, 6, 4, 3, 2, 2, 1];
const STATES = ['Running', 'Idle', 'Fault'];
const POINTS = Array.from({ length: 28 }, (_, index) => {
  const flow = 4 + ((index * 37) % 28);
  const noise = (((index * 53) % 11) - 5) / 6;
  return { x: flow, y: 0.8 + flow * 0.07 + noise * 0.35 };
});

const ITEMS: WidgetGridItem[] = [
  { id: 'share', x: 0, y: 0, w: 4, h: 3 },
  { id: 'columns', x: 4, y: 0, w: 4, h: 3 },
  { id: 'gauge', x: 8, y: 0, w: 4, h: 3 },
  { id: 'bars', x: 0, y: 3, w: 4, h: 3 },
  { id: 'waffle', x: 4, y: 3, w: 3, h: 3 },
  { id: 'heat', x: 7, y: 3, w: 5, h: 3 },
  { id: 'trend', x: 0, y: 6, w: 8, h: 3 },
  { id: 'distribution', x: 8, y: 6, w: 4, h: 3 },
  { id: 'clock', x: 0, y: 9, w: 4, h: 3 },
  { id: 'stack', x: 4, y: 9, w: 4, h: 3 },
  { id: 'scatter', x: 8, y: 9, w: 4, h: 3 },
];
const TITLES: Record<string, string> = {
  share: 'Devices by kind',
  columns: 'Energy, this year',
  gauge: 'Tank 2',
  bars: 'Output by line',
  waffle: 'Valves',
  heat: 'Load by day',
  trend: 'Pressure, last 15 minutes',
  distribution: 'Response time',
  clock: 'Load by hour',
  stack: 'Time by state',
  scatter: 'Pressure against flow',
};

function view(id: string, seed: number) {
  if (id === 'share') {
    const values = whole(vary([46, 27, 19, 8], seed));
    return (
      <WidgetShare
        label="Devices by kind"
        parts={PARTS.map((name, index) => ({ name, value: values[index]! }))}
        caption={(total) => `of ${total} devices`}
      />
    );
  }
  if (id === 'columns') {
    const values = whole(vary([31, 28, 35, 41, 38, 44, 52, 49, 40, 36, 30, 33], seed));
    return (
      <WidgetColumns
        label="Energy by month"
        columns={MONTHS.map((name, index) => ({ name, value: values[index]! }))}
        caption={(column) => `kWh in ${column.name}`}
      />
    );
  }
  if (id === 'gauge') {
    const value = Math.min(100, Math.round(vary([78], seed, 0.3)[0]!));
    return (
      <WidgetGauge
        label="Tank 2 fill level"
        value={value}
        limit={80}
        caption="% of capacity"
        status={
          value >= 80
            ? { label: 'At the limit of 80 %', tone: 'warning' }
            : { label: 'Below the limit of 80 %' }
        }
      />
    );
  }
  if (id === 'bars') {
    const values = whole(vary([128, 96, 71, 44, 12], seed));
    return (
      <WidgetBars
        label="Output by line"
        rows={RANK.map((name, index) => ({ name, value: values[index]! })).sort(
          (a, b) => b.value - a.value,
        )}
      />
    );
  }
  if (id === 'waffle')
    return (
      <WidgetWaffle
        label="Valves open"
        value={Math.round(vary([37], seed, 0.6)[0]!)}
        caption="of 100 valves open"
      />
    );
  if (id === 'heat') {
    const values = vary(LOAD.flat(), seed, 0.5);
    return (
      <WidgetHeat
        label="Load by day and two hours"
        rows={DAYS.map((name, day) => ({ name, cells: values.slice(day * 12, day * 12 + 12) }))}
        levels={LEVELS}
        cellLabel={(row, index, level) => `${row} ${index * 2}:00, ${level}`}
        scale={{ less: 'less', more: 'more' }}
      />
    );
  }
  if (id === 'trend') {
    const points = tenth(
      vary([1.1, 1.3, 1.2, 1.6, 1.8, 1.7, 2.1, 2.0, 2.3, 2.2, 2.4, 2.1, 2.5, 2.9, 2.6], seed, 0.25),
    );
    return (
      <WidgetTrend
        label="Pressure over 15 minutes"
        points={points}
        caption={(_, change) =>
          `bar, ${change >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(change * 10) / 10)} from a minute ago`
        }
      />
    );
  }
  if (id === 'distribution') {
    const bins = whole(vary([2, 5, 9, 16, 24, 31, 27, 19, 11, 6, 3, 1], seed));
    const half = bins.reduce((a, b) => a + b, 0) / 2;
    let run = 0;
    const middle = bins.findIndex((count) => (run += count) >= half);
    return (
      <WidgetDistribution
        label="Response times"
        bins={bins}
        middle={middle}
        value={(1 + middle * 0.8).toFixed(1)}
        caption="s median, 12 s at the 95th"
      />
    );
  }
  if (id === 'clock')
    return (
      <WidgetClock
        label="Load by hour, arrows choose the hour"
        hours={tenth(vary(HOURS, seed, 0.3))}
        caption={(hour) => `at ${String(hour).padStart(2, '0')}:00`}
      />
    );
  if (id === 'stack')
    return (
      <WidgetStack
        label="State of the lines"
        parts={STATES}
        lines={[
          { name: 'Line 1', values: vary([72, 22, 6], seed, 0.35) },
          { name: 'Line 2', values: vary([58, 30, 12], seed + 3, 0.35) },
          { name: 'Line 3', values: vary([81, 14, 5], seed + 6, 0.35) },
        ]}
      />
    );
  const pressure = vary(
    POINTS.map((point) => point.y),
    seed,
    0.2,
  );
  return (
    <WidgetScatter
      label="Pressure against flow"
      points={POINTS.map((point, index) => ({ x: point.x, y: pressure[index]! }))}
      format={(value) => value.toFixed(1)}
      caption={(point) => `bar at ${point.x} l/min`}
    />
  );
}

export function WidgetDataDemo({ seed = 0 }: { seed?: number }) {
  const [items, setItems] = useState(ITEMS);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <WidgetGrid
      label="Data views"
      items={items}
      itemLabel={(item) => TITLES[item.id]!}
      renderItem={(item) => <Widget title={TITLES[item.id]!}>{view(item.id, seed)}</Widget>}
      selected={selected}
      onSelect={setSelected}
      onLayout={setItems}
    />
  );
}
