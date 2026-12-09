import { useState, type CSSProperties } from 'react';
import { Button, SearchField } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';
import { Force } from './live';

/*
 * The search field on the Lab's bench (step 3): the package's SearchField, a thin field on its TextField. The
 * name is its placeholder, the icon and the cross are always there, Enter submits, Escape clears and, with nothing to clear, goes on
 * to the layer that holds the field. Two uses only: the Anchor and the folding search of a toolbar (LUN-11.31). Lab only.
 */

const VALUES = [
  ['empty', 'Empty'],
  ['typed', 'Typed'],
  ['long', 'Long'],
] as const;
const SITUATIONS = [
  ['normal', 'Normal'],
  ['working', 'Searching'],
] as const;
const PLACES = [
  ['alone', 'Alone'],
  ['bar', 'In a bar'],
] as const;
const WIDTHS = [
  ['160', '160 px'],
  ['240', '240 px'],
  ['400', '400 px'],
] as const;
const STATES = [
  ['rest', 'rest'],
  ['focus-visible', 'focus-visible'],
] as const;

type View = {
  id: number;
  size: string;
  value: string;
  situation: string;
  place: string;
  width: string;
  state: string;
};
const BASE: Omit<View, 'id'> = {
  size: 'm',
  value: 'empty',
  situation: 'normal',
  place: 'alone',
  width: '240',
  state: 'rest',
};
const views = (...list: Partial<View>[]): View[] =>
  list.map((view, index) => ({ ...BASE, ...view, id: index + 1 }));

const STATE_VIEWS = views(
  { value: 'empty' },
  { value: 'typed' },
  { value: 'typed', state: 'focus-visible' },
  { value: 'long' },
  { value: 'typed', situation: 'working' },
  { value: 'empty', width: '160' },
);
const BAR_VIEWS = views(
  ...SIZES.map(([size]) => ({ size, value: 'typed', place: 'bar', width: '320' })),
);
const SIZE_VIEWS = views(...SIZES.map(([size]) => ({ size, value: 'typed' })));
const KEY_VIEWS = views({ value: 'typed', width: '320' });

const TEXTS = {
  empty: '',
  typed: 'atlas',
  long: 'harbour documentary, tower interview and the May exports',
};

function Configured({ view }: { view: View }) {
  const [value, setValue] = useState(TEXTS[view.value as keyof typeof TEXTS]);
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [reached, setReached] = useState(0);
  const field = (
    <SearchField
      label="Search projects"
      clearLabel="Clear"
      value={value}
      onChange={setValue}
      onSubmit={(text) => setSubmitted((list) => [...list, text])}
      isPending={view.situation === 'working'}
    />
  );
  return (
    <div
      className="lab-choice"
      style={{ '--lab-choice-width': `${view.width}px` } as CSSProperties}
      // What the field does not take goes on to the layer around it, as an Escape that closes a list does.
      onKeyDown={(event) => {
        if (event.key === 'Escape') setReached((count) => count + 1);
      }}
    >
      {view.state === 'rest' ? (
        view.place === 'bar' ? null : (
          field
        )
      ) : (
        <Force state={view.state}>{field}</Force>
      )}
      {view.place === 'bar' && view.state === 'rest' && (
        <div className="lab-search-bar">
          <Button variant="text">Cancel</Button>
          {field}
          <Button variant="solid">Search</Button>
        </div>
      )}
      <p className="lab-search-log" aria-live="polite">
        Enter sent: {submitted.length ? submitted.map((text) => `"${text}"`).join(', ') : 'nothing'}
        <br />
        Escape went on to the layer: {reached} {reached === 1 ? 'time' : 'times'}
      </p>
    </div>
  );
}

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
const summary = (view: View) =>
  [
    'Search field',
    nameOf(VALUES, view.value),
    view.situation === 'normal' ? '' : 'searching',
    view.place === 'bar' ? 'in a bar' : '',
    view.state === 'rest' ? '' : view.state,
    nameOf(SIZES, view.size),
  ]
    .filter(Boolean)
    .join(' · ');

function Settings({ view, onChange }: { view: View; onChange: (next: View) => void }) {
  const set = (key: keyof View) => (value: string) => onChange({ ...view, [key]: value });
  const choice = (label: string, options: Options, key: keyof View) => (
    <Choice label={label} options={options} value={String(view[key])} onChange={set(key)} />
  );
  return (
    <div className="lab-control-group" role="group" aria-label="Search field">
      {choice('Value', VALUES, 'value')}
      {choice('Situation', SITUATIONS, 'situation')}
      {choice('Place', PLACES, 'place')}
      {choice('Size', SIZES, 'size')}
      {choice('Width', WIDTHS, 'width')}
      {choice('State', STATES, 'state')}
    </div>
  );
}

export function SearchBench() {
  return (
    <Bench
      name="Search field"
      dimensioned={false}
      first={STATE_VIEWS}
      comparisons={[
        { label: 'States', views: STATE_VIEWS },
        { label: 'In a bar', views: BAR_VIEWS },
        { label: 'Sizes', views: SIZE_VIEWS },
        { label: 'Keys', views: KEY_VIEWS },
      ]}
      summary={summary}
      settings={(current, onChange) => <Settings view={current} onChange={onChange} />}
      // Each configuration is drawn anew, so that a typed value never stays behind in another one.
      draw={(current) => (
        <Configured key={Object.values({ ...current, id: 0, size: '' }).join(' ')} view={current} />
      )}
      note="Type, press Enter, press Escape: the first Escape clears, and with nothing to clear it goes on to the layer around the field (the counter under it). The name is the placeholder; the icon and the cross are always there."
    />
  );
}
