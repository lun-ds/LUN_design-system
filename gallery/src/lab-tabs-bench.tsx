import { useState, type CSSProperties } from 'react';
import { TabPanel, Tabs } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';
import { Force } from './live';

/*
 * Tabs on the Lab's bench (owner, 2026-12-03): tabs that stand apart, bare at rest, and can be closed. The package's component since
 * the owner's approval the same day; here to try it in every form. Lab only.
 */

const CLOSES = [
  ['no', 'Not closable'],
  ['yes', 'Closable'],
] as const;
const COUNTS = [
  ['3', '3'],
  ['6', '6'],
  ['12', '12'],
] as const;
const ROOMS = [
  ['320', '320 px'],
  ['440', '440 px'],
  ['720', '720 px'],
] as const;
const UNSAVED = [
  ['none', 'None'],
  ['one', 'One'],
] as const;
const INTERACTIONS = [
  ['rest', 'rest'],
  ['hover', 'hover'],
  ['focus-visible', 'focus-visible'],
] as const;

type View = {
  id: number;
  size: string;
  close: string;
  count: string;
  room: string;
  unsaved: string;
  state: string;
};
const BASE: Omit<View, 'id'> = {
  size: 'm',
  close: 'yes',
  count: '3',
  room: '440',
  unsaved: 'one',
  state: 'rest',
};
const views = (...list: Partial<View>[]): View[] =>
  list.map((view, index) => ({ ...BASE, ...view, id: index + 1 }));

const FORM_VIEWS = views(
  { close: 'yes' },
  { close: 'no', unsaved: 'none' },
  { close: 'yes', unsaved: 'none' },
);
const MANY_VIEWS = views(
  { count: '12' },
  { count: '12', close: 'no' },
  { count: '6', room: '320' },
);
const STATE_VIEWS = views(...INTERACTIONS.slice(1).map(([state]) => ({ state })));
const SIZE_VIEWS = views(...SIZES.map(([size]) => ({ size })));

const FILES = [
  'Harbour.md',
  'Tower interview.md',
  'May exports.csv',
  'Notes.txt',
  'Storyboard.md',
  'Cut list.md',
  'Credits.md',
  'Music.csv',
  'Colour.md',
  'Titles.md',
  'Archive.md',
  'Letter.md',
];

function Strip({ view }: { view: View }) {
  const [files, setFiles] = useState(FILES.slice(0, Number(view.count)));
  const [value, setValue] = useState(files[0]!);
  const closable = view.close === 'yes';
  const options = files.map((name, index) => ({
    id: name,
    label: name,
    unsaved: view.unsaved === 'one' && index === 1 ? 'Unsaved changes' : undefined,
  }));
  const remove = (name: string) => {
    const at = files.indexOf(name);
    const rest = files.filter((file) => file !== name);
    setFiles(rest);
    if (name === value && rest.length) setValue(rest[Math.min(at, rest.length - 1)]!);
  };
  const panels = files.map((name) => (
    <TabPanel key={name} id={name}>
      <p className="lab-segment-panel">What stands below belongs to {name}.</p>
    </TabPanel>
  ));
  return closable ? (
    <Tabs
      label="Open files"
      options={options}
      value={value}
      onChange={setValue}
      closeLabel="Close"
      onClose={remove}
    >
      {panels}
    </Tabs>
  ) : (
    <Tabs label="Open files" options={options} value={value} onChange={setValue}>
      {panels}
    </Tabs>
  );
}

function Configured({ view }: { view: View }) {
  return (
    <div
      key={Object.values({ ...view, id: 0, size: '' }).join(' ')}
      className="lab-segment-room"
      style={{ '--lab-choice-width': `${view.room}px` } as CSSProperties}
    >
      {view.state === 'rest' ? (
        <Strip view={view} />
      ) : (
        // The second tab: the first is the chosen one.
        <Force state={view.state} target=".ui-tab:not([data-selected])">
          <Strip view={view} />
        </Force>
      )}
    </div>
  );
}

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
const summary = (view: View) =>
  [
    view.close === 'yes' ? 'closable' : '',
    view.unsaved === 'one' ? 'one unsaved' : '',
    `${view.count} tabs`,
    view.room === '440' ? '' : `in ${view.room} px`,
    nameOf(SIZES, view.size),
    view.state === 'rest' ? '' : view.state,
  ]
    .filter(Boolean)
    .join(' · ');

function Settings({ view, onChange }: { view: View; onChange: (next: View) => void }) {
  const set = (key: keyof View) => (value: string) => onChange({ ...view, [key]: value });
  const choice = (label: string, options: Options, key: keyof View) => (
    <Choice label={label} options={options} value={String(view[key])} onChange={set(key)} />
  );
  return (
    <div className="lab-control-group" role="group" aria-label="Tabs">
      {choice('Closing', CLOSES, 'close')}
      {choice('Unsaved', UNSAVED, 'unsaved')}
      {choice('Tabs', COUNTS, 'count')}
      {choice('Room', ROOMS, 'room')}
      {choice('Size', SIZES, 'size')}
      {choice('State', INTERACTIONS, 'state')}
    </div>
  );
}

export function TabsBench() {
  return (
    <Bench
      name="Tabs"
      dimensioned={false}
      first={FORM_VIEWS}
      comparisons={[
        { label: 'Forms', views: FORM_VIEWS },
        { label: 'Many tabs', views: MANY_VIEWS },
        { label: 'States', views: STATE_VIEWS },
        { label: 'Sizes', views: SIZE_VIEWS },
      ]}
      summary={summary}
      settings={(current, onChange) => <Settings view={current} onChange={onChange} />}
      draw={(current) => <Configured view={current} />}
      note="Arrows move between the tabs; Delete closes the tab you stand on, the cross has no stop of its own. The pencil (unsaved changes) and the cross show on the chosen tab and, on the others, on hover or focus: bare at rest. A row that runs over scrolls sideways, and the chosen tab is brought into view."
    />
  );
}
