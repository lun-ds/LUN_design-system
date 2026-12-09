import { useState, type CSSProperties } from 'react';
import { Button, NumberField, TextField, type IconName } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';

/*
 * The additions to a field on the Lab's bench (step 2): a unit, an icon, clearing, showing a password, a number field and
 * dragging a number. They are the package's: here to try them in every form and size. The list of a unit to choose is a layer of
 * the page, so it is tried on the gallery page, not on this scaled bench.
 */

const KINDS = [
  ['text', 'Text field'],
  ['password', 'Password'],
  ['number', 'Number field'],
] as const;
const VALUES = [
  ['empty', 'Empty'],
  ['filled', 'Filled'],
  ['long', 'Long'],
] as const;
const NAMINGS = [
  ['shown', 'Name shown'],
  ['placeholder', 'Name as placeholder'],
] as const;
const ICONS = [
  ['none', 'No icon'],
  ['search', 'Search'],
  ['mail', 'Mail'],
] as const;
const UNITS = [
  ['none', 'No unit'],
  ['px', 'px'],
  ['ms', 'ms'],
  ['%', '%'],
] as const;
const CLEARS = [
  ['no', 'No'],
  ['yes', 'Can be cleared'],
] as const;
const BUTTONS = [
  ['none', 'No buttons (arrows)'],
  ['stepper', 'Minus and plus'],
] as const;
const SCRUBS = [
  ['no', 'No dragging'],
  ['yes', 'Drag the name or the unit'],
] as const;
const SITUATIONS = [
  ['normal', 'Normal'],
  ['error', 'Error'],
  ['working', 'Working'],
] as const;
const WIDTHS = [
  ['160', '160 px'],
  ['240', '240 px'],
  ['320', '320 px'],
] as const;

type View = {
  id: number;
  size: string;
  kind: string;
  value: string;
  naming: string;
  icon: string;
  unit: string;
  clear: string;
  buttons: string;
  scrub: string;
  situation: string;
  width: string;
};
const BASE: Omit<View, 'id'> = {
  size: 'm',
  kind: 'text',
  value: 'filled',
  naming: 'shown',
  icon: 'none',
  unit: 'none',
  clear: 'no',
  buttons: 'none',
  scrub: 'no',
  situation: 'normal',
  width: '240',
};
const views = (...list: Partial<View>[]): View[] =>
  list.map((view, index) => ({ ...BASE, ...view, id: index + 1 }));

const NUMBER = { kind: 'number', unit: 'px' };
const UNIT_VIEWS = views(
  NUMBER,
  { ...NUMBER, value: 'empty' },
  { ...NUMBER, naming: 'placeholder', value: 'empty' },
  { unit: '%', kind: 'number' },
  { unit: 'ms', kind: 'number', situation: 'error' },
  { ...NUMBER, situation: 'working', width: '160' },
);
const ICON_VIEWS = views(
  { icon: 'mail' },
  { icon: 'mail', value: 'empty' },
  { icon: 'search', value: 'empty', naming: 'placeholder' },
  { icon: 'search', naming: 'placeholder' },
);
const CLEAR_VIEWS = views(
  { clear: 'yes' },
  { clear: 'yes', value: 'empty' },
  { clear: 'yes', icon: 'search', naming: 'placeholder' },
  { clear: 'yes', value: 'long' },
  { ...NUMBER, clear: 'yes' },
  { clear: 'yes', situation: 'error' },
);
const PASSWORD_VIEWS = views(
  { kind: 'password' },
  { kind: 'password', value: 'empty' },
  { kind: 'password', situation: 'error' },
);
const NUMBER_VIEWS = views(
  NUMBER,
  { ...NUMBER, buttons: 'stepper' },
  { kind: 'number' },
  { kind: 'number', buttons: 'stepper', width: '160' },
);
const SCRUB_VIEWS = views(
  { ...NUMBER, scrub: 'yes' },
  { kind: 'number', scrub: 'yes' },
  { ...NUMBER, scrub: 'yes', value: 'empty' },
);
const SIZE_VIEWS = views(
  ...SIZES.map(([size]) => ({ size, icon: 'search', clear: 'yes' })),
  ...SIZES.map(([size]) => ({ ...NUMBER, size, buttons: 'stepper' })),
);

const TEXTS = {
  text: { name: 'Name', filled: 'Atlas export', long: 'Atlas export for the reading group of May' },
  password: { name: 'Password', filled: 'correct horse', long: 'correct horse battery staple' },
  number: { name: 'Width', filled: '1280', long: '4096' },
};

function AdditionField({ view, done }: { view: View; done: boolean }) {
  const kind = view.kind as keyof typeof TEXTS;
  const words = TEXTS[kind];
  const example =
    view.icon === 'mail' ? 'mina.okafor@example.com' : words[view.value as 'filled' | 'long'];
  const initial = view.value === 'empty' ? '' : example;
  const name = view.icon === 'search' ? 'Search' : view.icon === 'mail' ? 'E-mail' : words.name;
  const [text, setText] = useState(initial);
  const [number, setNumber] = useState<number | null>(initial ? Number(initial) : null);
  const common = {
    label: name,
    showLabel: view.naming === 'shown',
    icon: view.icon === 'none' ? undefined : (view.icon as IconName),
    unit: view.unit === 'none' ? undefined : view.unit,
    isInvalid: view.situation === 'error' && !done,
    isPending: view.situation === 'working' && !done,
    description: view.situation === 'error' && !done ? 'The system says what is wrong.' : undefined,
  };
  if (kind === 'number')
    return (
      <NumberField
        {...common}
        value={number}
        onChange={setNumber}
        minValue={0}
        maxValue={4096}
        scrub={view.scrub === 'yes'}
        clearLabel={view.clear === 'yes' ? 'Clear' : undefined}
        stepLabels={
          view.buttons === 'stepper' ? { decrease: 'Decrease', increase: 'Increase' } : undefined
        }
      />
    );
  return (
    <TextField
      {...common}
      value={text}
      onChange={setText}
      type={kind === 'password' ? 'password' : 'text'}
      clearLabel={view.clear === 'yes' && kind !== 'password' ? 'Clear' : undefined}
      showPasswordLabel={kind === 'password' ? 'Show password' : undefined}
      autoComplete="off"
    />
  );
}

function Configured({ view, done }: { view: View; done: boolean }) {
  return (
    // Each configuration is drawn anew, so that a typed value never stays behind in another one.
    <div
      key={Object.values({ ...view, id: 0, size: '' }).join(' ')}
      className="lab-choice"
      style={{ '--lab-choice-width': `${view.width}px` } as CSSProperties}
    >
      <AdditionField view={view} done={done} />
    </div>
  );
}

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
/* A caption says only what differs from the usual. */
const summary = (view: View) =>
  [
    nameOf(KINDS, view.kind),
    view.value === 'filled' ? '' : nameOf(VALUES, view.value),
    view.naming === 'shown' ? '' : 'placeholder',
    view.icon === 'none' ? '' : `icon ${view.icon}`,
    view.unit === 'none' ? '' : view.unit,
    view.clear === 'yes' ? 'clear' : '',
    view.kind === 'number' && view.buttons === 'stepper' ? 'minus and plus' : '',
    view.kind === 'number' && view.scrub === 'yes' ? 'drag' : '',
    view.situation === 'normal' ? '' : view.situation,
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
    <>
      <div className="lab-control-group" role="group" aria-label="Field">
        {choice('Kind', KINDS, 'kind')}
        {choice('Size', SIZES, 'size')}
        {choice('Width', WIDTHS, 'width')}
        {choice('Value', VALUES, 'value')}
        {choice('Name', NAMINGS, 'naming')}
        {choice('Situation', SITUATIONS, 'situation')}
      </div>
      <div className="lab-control-group" role="group" aria-label="Additions">
        {choice('Icon', ICONS, 'icon')}
        {choice('Unit text', UNITS, 'unit')}
        {view.kind !== 'password' && choice('Clear', CLEARS, 'clear')}
        {view.kind === 'number' && choice('Buttons', BUTTONS, 'buttons')}
        {view.kind === 'number' && choice('Drag', SCRUBS, 'scrub')}
      </div>
    </>
  );
}

export function AdditionBench() {
  const [done, setDone] = useState(false);
  return (
    <Bench
      name="Field additions"
      dimensioned={false}
      first={UNIT_VIEWS}
      comparisons={[
        { label: 'Unit', views: UNIT_VIEWS },
        { label: 'Icon', views: ICON_VIEWS },
        { label: 'Clear', views: CLEAR_VIEWS },
        { label: 'Password', views: PASSWORD_VIEWS },
        { label: 'Number', views: NUMBER_VIEWS },
        { label: 'Drag to change', views: SCRUB_VIEWS },
        { label: 'Sizes', views: SIZE_VIEWS },
      ]}
      tools={
        <Button variant="text" onPress={() => setDone(!done)}>
          {done ? 'Run again' : 'Finish'}
        </Button>
      }
      summary={summary}
      settings={(current, onChange) => <Settings view={current} onChange={onChange} />}
      draw={(current) => <Configured view={current} done={done} />}
      note="The package's fields. Escape clears a field that can be cleared. A number field: arrows step by 1, with Shift by 10; it holds 0 to 4096 and takes a typed value on leaving or Enter; the mouse wheel changes nothing. Dragging: sideways, 1 per 4 px, with Shift 10. A unit to choose: see the gallery page NumberField."
    />
  );
}
