import { useState, type CSSProperties } from 'react';
import { SegmentedControl, TabPanel, Tabs, type IconName } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';
import { Force } from './live';

/*
 * The segmented control on the Lab's bench (owner 2026-12-01): one choice out of a few in a line, to set how something is
 * shown. The package's component since the owner's approval the same day; here to try it in every form beside the tabs.
 */

const SEGMENTS: readonly { id: string; name: string; icon: IconName }[] = [
  { id: 'desktop', name: 'Desktop', icon: 'device-desktop' },
  { id: 'tablet', name: 'Tablet', icon: 'device-tablet' },
  { id: 'phone', name: 'Phone', icon: 'device-mobile' },
  { id: 'full', name: 'Full', icon: 'arrows-maximize' },
  { id: 'print', name: 'Print', icon: 'printer' },
];

const WHATS = [
  ['segments', 'Segmented control'],
  ['tabs', 'Tabs (package today)'],
] as const;
const LOOKS = [
  ['row', 'The row alone'],
  ['floating', 'Floating'],
] as const;
const CONTENTS = [
  ['text', 'Words'],
  ['both', 'Sign and words'],
  ['icon', 'Sign alone'],
] as const;
const COUNTS = [
  ['2', '2'],
  ['3', '3'],
  ['4', '4'],
  ['5', '5'],
] as const;
const WIDTHS = [
  ['hug', 'As its content'],
  ['fill', 'Fills the row'],
] as const;
const ROOMS = [
  ['240', '240 px'],
  ['320', '320 px'],
  ['480', '480 px'],
] as const;
const GROUNDS = [
  ['page', 'On the page'],
  ['work', 'Over a working ground'],
] as const;
const INTERACTIONS = [
  ['rest', 'rest'],
  ['hover', 'hover'],
  ['pressed', 'pressed'],
  ['focus-visible', 'focus-visible'],
] as const;

type View = {
  id: number;
  size: string;
  what: string;
  look: string;
  content: string;
  count: string;
  fill: string;
  room: string;
  ground: string;
  state: string;
};
const BASE: Omit<View, 'id'> = {
  size: 'm',
  what: 'segments',
  look: 'row',
  content: 'text',
  count: '3',
  fill: 'hug',
  room: '480',
  ground: 'page',
  state: 'rest',
};
const views = (...list: Partial<View>[]): View[] =>
  list.map((view, index) => ({ ...BASE, ...view, id: index + 1 }));

const LOOK_VIEWS = views(
  ...GROUNDS.flatMap(([ground]) =>
    LOOKS.map(([look]) => ({ look, ground, content: 'both', room: '320' })),
  ),
);
const CONTENT_VIEWS = views(...CONTENTS.map(([content]) => ({ content })));
const WIDTH_VIEWS = views(
  { count: '2' },
  { count: '5' },
  { fill: 'fill', room: '320' },
  { count: '5', room: '240', content: 'both' },
  { count: '5', room: '480', content: 'both' },
  { count: '5', room: '240' },
);
const SIZE_VIEWS = views(...SIZES.map(([size]) => ({ size, content: 'both' })));
const STATE_VIEWS = views(
  ...INTERACTIONS.slice(1).flatMap(([state]) => [{ state }, { state, look: 'floating' }]),
);
const TAB_VIEWS = views({ content: 'text' }, { what: 'tabs' }, { look: 'floating' });

function Segments({ view }: { view: View }) {
  const options = SEGMENTS.slice(0, Number(view.count)).map(({ id, name, icon }) =>
    view.content === 'text' ? { id, label: name } : { id, label: name, icon },
  );
  const [value, setValue] = useState(options[0]!.id);
  return (
    <SegmentedControl
      label="Viewport"
      options={options}
      value={value}
      onChange={setValue}
      iconOnly={view.content === 'icon'}
      fill={view.fill === 'fill'}
      variant={view.look === 'floating' ? 'floating' : 'row'}
    />
  );
}

function PackageTabs({ view }: { view: View }) {
  const options = SEGMENTS.slice(0, Number(view.count));
  const [value, setValue] = useState(options[0]!.id);
  return (
    <Tabs
      label="Viewport"
      options={options.map(({ id, name }) => ({ id, label: name }))}
      value={value}
      onChange={setValue}
    >
      {options.map(({ id, name }) => (
        <TabPanel key={id} id={id}>
          <p className="lab-segment-panel">What stands below belongs to {name}.</p>
        </TabPanel>
      ))}
    </Tabs>
  );
}

function Configured({ view }: { view: View }) {
  const control = view.what === 'tabs' ? <PackageTabs view={view} /> : <Segments view={view} />;
  return (
    // Each configuration is drawn anew, so that a choice or a forced state never stays behind.
    <div
      key={Object.values({ ...view, id: 0, size: '' }).join(' ')}
      className="lab-segment-room"
      data-ground={view.ground}
      style={{ '--lab-choice-width': `${view.room}px` } as CSSProperties}
    >
      {view.state === 'rest' ? (
        control
      ) : (
        // The second segment: the first is the chosen one.
        <Force state={view.state} target=".ui-segments .ui-segment + .ui-segment">
          {control}
        </Force>
      )}
    </div>
  );
}

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
/* A caption says only what differs from the usual. */
const summary = (view: View) =>
  [
    view.what === 'tabs' ? nameOf(WHATS, 'tabs') : nameOf(LOOKS, view.look),
    view.what === 'tabs' ? '' : nameOf(CONTENTS, view.content),
    `${view.count} choices`,
    view.fill === 'fill' ? nameOf(WIDTHS, view.fill) : '',
    view.room === '480' ? '' : `in ${view.room} px`,
    view.ground === 'page' ? '' : nameOf(GROUNDS, view.ground),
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
    <>
      <div className="lab-control-group" role="group" aria-label="Control">
        {choice('Element', WHATS, 'what')}
        {choice('Look', LOOKS, 'look')}
        {choice('Content', CONTENTS, 'content')}
        {choice('Choices', COUNTS, 'count')}
        {choice('Size', SIZES, 'size')}
      </div>
      <div className="lab-control-group" role="group" aria-label="Place">
        {choice('Width', WIDTHS, 'fill')}
        {choice('Room', ROOMS, 'room')}
        {choice('Ground', GROUNDS, 'ground')}
        {choice('State', INTERACTIONS, 'state')}
      </div>
    </>
  );
}

export function SegmentBench() {
  return (
    <Bench
      name="Segmented control"
      dimensioned={false}
      first={LOOK_VIEWS}
      comparisons={[
        { label: 'Looks', views: LOOK_VIEWS },
        { label: 'Content', views: CONTENT_VIEWS },
        { label: 'Count and width', views: WIDTH_VIEWS },
        { label: 'Sizes', views: SIZE_VIEWS },
        { label: 'States', views: STATE_VIEWS },
        { label: 'Beside tabs', views: TAB_VIEWS },
      ]}
      summary={summary}
      settings={(current, onChange) => <Settings view={current} onChange={onChange} />}
      draw={(current) => <Configured view={current} />}
      note="A radio group’s behaviour: Tab enters it once, the arrows move and choose. All segments are as wide as the widest. Where words do not fit and every segment has a sign, the signs stand alone; words without signs are cut, and a product takes a Select."
    />
  );
}
