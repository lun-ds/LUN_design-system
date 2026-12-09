import { useState } from 'react';
import {
  ActionList,
  Button,
  Checkbox,
  RadioGroup,
  RowGroup,
  Stack,
  Switch,
  type SignSide,
} from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';
import { Force } from './live';

/*
 * The choices on the Lab's bench (owner, 2026-11-29): checkbox, radio and switch on the button's measures, with their states mixed,
 * error and working. An error is a state, as danger is: the row is red, nothing is added and nothing moves, and
 * the message is the system's, never the control's. While a switch works its thumb pulses; full colour and still means done. Lab only: the controls are React Aria's with the package's class names.
 */

const ELEMENTS = [
  ['checkbox', 'Checkbox'],
  ['radio', 'Radio'],
  ['switch', 'Switch'],
  ['actions', 'Action list'],
  ['molecule', 'Molecule (a form)'],
] as const;
/* The sign after the text or before it, as a button has its icon after or before (owner, 2026-11-29). */
const SIDES = [
  ['end', 'Sign right'],
  ['start', 'Sign left'],
] as const;
const GROUPS = [
  ['single', 'One row'],
  ['group', 'Group of three'],
] as const;
const VALUES = [
  ['off', 'Off'],
  ['on', 'On'],
  ['mixed', 'Mixed (checkbox)'],
] as const;
const SITUATIONS = [
  ['normal', 'Normal'],
  ['error', 'Error'],
  ['working', 'Working (switch)'],
] as const;
const INTERACTIONS = [
  ['rest', 'rest'],
  ['hover', 'hover'],
  ['focus-visible', 'focus-visible'],
  ['pressed', 'pressed'],
] as const;
const TEXTS = [
  ['short', 'Short', 'Send a copy'],
  ['long', 'Long', 'Send a copy of every export to the people who follow this project'],
] as const;
const DESCRIPTIONS = [
  ['none', 'None'],
  ['below', 'Below the name'],
] as const;
const WIDTHS = [
  ['160', '160 px'],
  ['240', '240 px'],
  ['320', '320 px'],
  ['hug', 'As its content'],
] as const;

type View = {
  id: number;
  size: string;
  element: string;
  group: string;
  value: string;
  situation: string;
  side: string;
  state: string;
  text: string;
  description: string;
  width: string;
};

const BASE: Omit<View, 'id'> = {
  size: 'm',
  element: 'checkbox',
  group: 'single',
  value: 'off',
  situation: 'normal',
  side: 'end',
  state: 'rest',
  text: 'short',
  description: 'none',
  width: '240',
};
const views = (...list: Partial<View>[]): View[] =>
  list.map((view, index) => ({ ...BASE, ...view, id: index + 1 }));

/* The states decided on 2026-11-29, each to look at in one go. */
const RADIO_VIEWS = views(
  ...['off', 'on'].map((value) => ({ element: 'radio', group: 'group', value })),
  { element: 'radio', group: 'group', value: 'off', situation: 'error' },
);
const ACTION_VIEWS = views(...SIZES.map(([size]) => ({ element: 'actions', size, width: '320' })));
const ERROR_VIEWS = views(
  ...['off', 'on', 'mixed'].map((value) => ({ value, situation: 'error' })),
  { element: 'radio', group: 'group', value: 'on', situation: 'error' },
  ...['off', 'on'].map((value) => ({ element: 'switch', value, situation: 'error' })),
);
const WORKING_VIEWS = views(
  ...['on', 'off'].flatMap((value) =>
    ['xs', 'm', 'l'].map((size) => ({ element: 'switch', value, size, situation: 'working' })),
  ),
);
/* Both sides, row by row. */
const SIDE_VIEWS = views(
  ...SIDES.flatMap(([side]) => [
    { value: 'on', side },
    { element: 'switch', value: 'on', side },
    { element: 'switch', value: 'off', side },
  ]),
);
/* Atoms put together with nothing set by hand: what the atoms and their containers bring. */
const MOLECULE_VIEWS = views(
  ...SIDES.map(([side]) => ({ element: 'molecule', side, width: '320' })),
);
const OVERVIEW_VIEWS = views(
  { value: 'off' },
  { value: 'on' },
  { value: 'mixed' },
  { element: 'radio', group: 'group', value: 'on' },
  { element: 'switch', value: 'off' },
  { element: 'switch', value: 'on' },
);

/** What does not exist falls back: mixed is a checkbox's, working a switch's, and a running choice takes no pointer. */
const fitted = (view: View): View => {
  const value = view.value === 'mixed' && view.element !== 'checkbox' ? 'on' : view.value;
  const situation =
    view.situation === 'working' && view.element !== 'switch' ? 'normal' : view.situation;
  const state = situation === 'working' && view.state !== 'focus-visible' ? 'rest' : view.state;
  return { ...view, value, situation, state };
};

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
const summary = (view: View) => {
  const shown = fitted(view);
  if (shown.element === 'molecule')
    return ['Molecule', nameOf(SIDES, shown.side), nameOf(SIZES, shown.size)].join(' · ');
  if (shown.element === 'actions') return ['Action list', nameOf(SIZES, shown.size)].join(' · ');
  return [
    nameOf(ELEMENTS, shown.element),
    nameOf(VALUES, shown.value).replace(' (checkbox)', ''),
    shown.situation === 'normal' ? '' : shown.situation,
    nameOf(SIDES, shown.side),
    nameOf(SIZES, shown.size),
    shown.state === 'rest' ? '' : shown.state,
  ]
    .filter(Boolean)
    .join(' · ');
};

const SECOND = 'A note that explains the choice';

/** The package's checkbox keeps no state of its own: the Lab holds it, so that a press shows its answer. */
function LiveCheckbox({
  label,
  on = false,
  mixed = false,
  ...props
}: {
  label: string;
  on?: boolean;
  mixed?: boolean;
  description?: string;
  invalid?: boolean;
  signSide: SignSide;
}) {
  const [checked, setChecked] = useState(on);
  return (
    <Checkbox {...props} label={label} mixed={mixed} checked={checked} onChange={setChecked} />
  );
}
function LiveRadio({
  on,
  rows,
  view,
}: {
  on: boolean;
  rows: readonly { id: string; label: string; description?: string }[];
  view: View;
}) {
  const [value, setValue] = useState(on ? rows[0]!.id : '');
  return (
    <RadioGroup
      label="Copies"
      options={rows}
      value={value}
      onChange={setValue}
      invalid={view.situation === 'error'}
      signSide={view.side as SignSide}
    />
  );
}

const ACTIONS = [
  { id: 'open', label: 'Open a project' },
  { id: 'add', label: 'Add a language', description: 'For all rows of the export', icon: 'plus' },
  { id: 'import', label: 'Import a table' },
] as const;

/* A small settings form. No atom has a margin: rows of a block stand on each other, the form keeps the group gap between its blocks,
   and the buttons bring their own container. */
function Molecule({ view }: { view: View }) {
  const side = view.side as SignSide;
  return (
    <div
      className="lab-choice lab-molecule"
      style={{ '--lab-choice-width': `${view.width}px` } as React.CSSProperties}
    >
      <Stack>
        <RowGroup label="Export">
          <LiveCheckbox label="Send by e-mail" on signSide={side} />
          <Switch defaultSelected signSide={side}>
            Save automatically
          </Switch>
          <LiveCheckbox label="Keep an archive" signSide={side} />
        </RowGroup>
        <LiveRadio
          on
          view={view}
          rows={[
            { id: 'a', label: 'As a table' },
            { id: 'b', label: 'As a document' },
            { id: 'c', label: 'As both' },
          ]}
        />
        <div className="ui-actions">
          <Button variant="text">Cancel</Button>
          <Button variant="solid">Export</Button>
        </div>
      </Stack>
    </div>
  );
}

const ROWS = ['', 'Send it to me too', 'Keep it for 30 days'];

/** The configured control: one row, or a group of three. `done` answers a working one: the Lab's stand-in for the system. */
function Configured({ view, done }: { view: View; done: boolean }) {
  const { element, group, value, situation, state } = view;
  if (element === 'molecule') return <Molecule view={view} />;
  if (element === 'actions')
    return (
      <div
        className="lab-choice"
        style={{ '--lab-choice-width': `${view.width}px` } as React.CSSProperties}
      >
        <ActionList label="Project actions" actions={ACTIONS} onAction={() => {}} />
      </div>
    );
  const invalid = situation === 'error';
  const side = view.side as SignSide;
  const description = view.description === 'below' ? SECOND : undefined;
  const rows = (group === 'group' ? [0, 1, 2] : [0]).map((index) => ({
    id: String(index),
    label: index ? ROWS[index]! : TEXTS.find(([id]) => id === view.text)![2],
    description,
  }));
  const on = value === 'on';
  const control =
    element === 'radio' ? (
      <LiveRadio on={on} rows={rows} view={view} />
    ) : (
      <RowGroup label="Copies">
        {rows.map((row, index) =>
          element === 'switch' ? (
            <Switch
              key={row.id}
              description={description}
              defaultSelected={on && index === 0}
              isInvalid={invalid}
              isPending={situation === 'working' && index === 0 && !done}
              signSide={side}
            >
              {row.label}
            </Switch>
          ) : (
            <LiveCheckbox
              key={row.id}
              label={row.label}
              description={description}
              on={on && index === 0}
              mixed={value === 'mixed' && index === 0}
              invalid={invalid}
              signSide={side}
            />
          ),
        )}
      </RowGroup>
    );
  return (
    // Each configuration is drawn anew, so that a value set by default or a forced state never stays behind.
    <div
      key={`${element} ${group} ${value} ${state} ${view.side} ${situation}`}
      className="lab-choice"
      style={
        {
          '--lab-choice-width': view.width === 'hug' ? 'max-content' : `${view.width}px`,
        } as React.CSSProperties
      }
    >
      {state === 'rest' ? (
        control
      ) : (
        <Force state={state} target=".ui-checkbox, .ui-radio, .ui-switch">
          {control}
        </Force>
      )}
    </div>
  );
}

function Settings({ view, onChange }: { view: View; onChange: (next: View) => void }) {
  const set = (key: keyof View) => (value: string) => onChange({ ...view, [key]: value });
  const shown = fitted(view);
  const only = (options: Options, ids: string[]) => options.filter(([id]) => ids.includes(id));
  const side = (
    <Choice label="Sign side" options={SIDES} value={view.side} onChange={set('side')} />
  );
  if (view.element === 'actions')
    return (
      <div className="lab-control-group" role="group" aria-label="Action list">
        <Choice label="Element" options={ELEMENTS} value={view.element} onChange={set('element')} />
        <Choice label="Size" options={SIZES} value={view.size} onChange={set('size')} />
        <Choice
          label="Width"
          options={only(WIDTHS, ['240', '320'])}
          value={view.width}
          onChange={set('width')}
        />
      </div>
    );
  if (view.element === 'molecule')
    return (
      <div className="lab-control-group" role="group" aria-label="Molecule">
        <Choice label="Element" options={ELEMENTS} value={view.element} onChange={set('element')} />
        <Choice label="Size" options={SIZES} value={view.size} onChange={set('size')} />
        {side}
        <Choice
          label="Width"
          options={only(WIDTHS, ['240', '320'])}
          value={view.width}
          onChange={set('width')}
        />
      </div>
    );
  return (
    <>
      <div className="lab-control-group" role="group" aria-label="Choice">
        <Choice label="Element" options={ELEMENTS} value={view.element} onChange={set('element')} />
        <Choice label="As" options={GROUPS} value={view.group} onChange={set('group')} />
        <Choice label="Size" options={SIZES} value={view.size} onChange={set('size')} />
        {side}
        <Choice
          label="Value"
          options={only(
            VALUES,
            view.element === 'checkbox' ? ['off', 'on', 'mixed'] : ['off', 'on'],
          )}
          value={shown.value}
          onChange={set('value')}
        />
        <Choice
          label="Situation"
          options={only(
            SITUATIONS,
            view.element === 'switch' ? ['normal', 'error', 'working'] : ['normal', 'error'],
          )}
          value={shown.situation}
          onChange={set('situation')}
        />
        <Choice
          label="State"
          options={
            shown.situation === 'working'
              ? only(INTERACTIONS, ['rest', 'focus-visible'])
              : INTERACTIONS
          }
          value={shown.state}
          onChange={set('state')}
        />
      </div>
      <div className="lab-control-group" role="group" aria-label="Text">
        <Choice
          label="Text"
          options={TEXTS.map(([id, name]) => [id, name] as const)}
          value={view.text}
          onChange={set('text')}
        />
        <Choice
          label="Description"
          options={DESCRIPTIONS}
          value={view.description}
          onChange={set('description')}
        />
        <Choice label="Width" options={WIDTHS} value={view.width} onChange={set('width')} />
      </div>
    </>
  );
}

export function ChoiceBench() {
  const [done, setDone] = useState(false);
  return (
    <Bench
      name="Choice"
      dimensioned={false}
      first={WORKING_VIEWS}
      comparisons={[
        { label: 'Switch working', views: WORKING_VIEWS },
        { label: 'Sign side', views: SIDE_VIEWS },
        { label: 'Molecule', views: MOLECULE_VIEWS },
        { label: 'Radio', views: RADIO_VIEWS },
        { label: 'Action list', views: ACTION_VIEWS },
        { label: 'Error', views: ERROR_VIEWS },
        { label: 'Overview', views: OVERVIEW_VIEWS },
      ]}
      tools={
        <Button variant="text" onPress={() => setDone(!done)}>
          {done ? 'Run again' : 'Finish'}
        </Button>
      }
      summary={summary}
      settings={(current, onChange) => <Settings view={current} onChange={onChange} />}
      draw={(current) => <Configured view={fitted(current)} done={done} />}
      note={
        'An error is a state, as danger is: the row is red, nothing is added or moves; its message is the system’s. Mixed: checkbox only. Working: switch only, at rest or focus; "Finish" in the bar answers it. "!" marks a value off the 4 px grid; widths the text decides and 2 px strokes are not measured against it.'
      }
    />
  );
}
