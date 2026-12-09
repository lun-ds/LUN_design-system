import { Button, IconButton } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { FORMS, LinedIcon, SIZES, STATES, VARIANTS, type Form, type Variant } from './lab-buttons';
import { GROUNDS, groundImage } from './lab-grounds';
import { Force } from './live';

/* The buttons on the Lab's bench: what a view of a button can be configured to. */

/* What floats over content is white with a shadow: one button by itself, or one card that several quiet ones share. */
const GROUPS = [
  ['single', 'One button'],
  ['card', 'Tool card'],
] as const;
const TOOLS = [
  ['pointer', 'Select'],
  ['hand-stop', 'Move'],
  ['zoom-in', 'Zoom in'],
  ['message-circle', 'Comment'],
] as const;
/* A button carries at most one line, so working (loading) and scrolling can never be drawn at once. */
const LINES = [
  ['none', 'No line'],
  ['working', 'Working (loading)'],
  ['scroll', 'Scroll (icon only)'],
  ['dwell', 'Dwell (icon only)'],
] as const;
const INTERACTIONS = STATES.filter((state) => state !== 'pending').map(
  (state) => [state, state] as const,
);
const LABELS = [
  ['short', 'Short', 'Export'],
  ['medium', 'Medium', 'Export the selected rows'],
  ['long', 'Long', 'Export the selected rows as a table for the archive'],
  ['word', 'One long word', 'Donaudampfschifffahrtsgesellschaftskapitän'],
] as const;
const OVERFLOWS = [
  ['wrap', 'Wrap the line'],
  ['truncate', 'Cut with …'],
] as const;
/** Which buttons exist: scroll and dwell belong to an icon button that stands for a section, never to a primary or danger action. */
const lineFits = (line: string, variant: Variant, form: Form) =>
  line === 'none' ||
  line === 'working' ||
  (form === 'icon' && !['primary', 'danger', 'floating'].includes(variant));
/** A running action takes no pointer; a dwell is a resting pointer, so it has no press and no key. */
const stateFits = (state: string, line: string) =>
  line === 'working'
    ? state === 'rest' || state === 'focus-visible'
    : line === 'dwell'
      ? state === 'rest' || state === 'hover'
      : true;
type Config = {
  group: string;
  ground: string;
  variant: Variant;
  form: Form;
  label: string;
  overflow: string;
  line: string;
  state: string;
};

/** The configured button, or the tool card. */
function Configured({ config }: { config: Config }) {
  const { group, variant, form, label, overflow, line, state } = config;
  if (group === 'card')
    return (
      <div className="lab-tool-card">
        {TOOLS.map(([icon, name], index) => (
          <IconButton key={icon} icon={icon} label={name} variant={index ? 'text' : 'solid'} />
        ))}
      </div>
    );
  const text = LABELS.find(([id]) => id === label)![2];
  const pending = line === 'working';
  let button =
    form === 'icon' ? (
      <IconButton
        icon="download"
        label={`Export, ${variant}`}
        variant={variant}
        isPending={pending}
      />
    ) : (
      <Button
        variant={variant}
        isPending={pending}
        icon={form === 'before' ? 'download' : undefined}
        iconEnd={form === 'after' ? 'arrow-right' : undefined}
        truncate={overflow === 'truncate'}
      >
        {text}
      </Button>
    );
  if (line === 'scroll' || line === 'dwell')
    button = (
      <LinedIcon
        line={
          <span
            className={`shell-section-line${line === 'dwell' ? ' shell-section-charge' : ''}`}
            aria-hidden="true"
          >
            <span
              className="shell-section-progress"
              style={line === 'scroll' ? { transform: 'scaleY(0.5)' } : undefined}
            />
          </span>
        }
      >
        {button}
      </LinedIcon>
    );
  // A forced state is set once on the element, so each state draws its own.
  if (state !== 'rest')
    button = (
      <Force key={state} state={state}>
        {button}
      </Force>
    );
  return form === 'icon' ? button : <div className="lab-bench-long">{button}</div>;
}

/** A view: one configured button in one size. */
type View = Config & { id: number; size: string };
const FIRST: View = {
  id: 1,
  size: 'm',
  group: 'single',
  ground: 'page',
  variant: 'ghost',
  form: 'before',
  label: 'medium',
  overflow: 'wrap',
  line: 'none',
  state: 'rest',
};

/** A line that stops fitting the button falls back to none, and a state that stops fitting the line to rest. */
const fitted = (view: View): View => {
  const line = lineFits(view.line, view.variant, view.form) ? view.line : 'none';
  return { ...view, line, state: stateFits(view.state, line) ? view.state : 'rest' };
};

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
/** A view in a few words: what differs from the plain case is said, the rest is left out. */
const summary = (view: View) => {
  const shown = fitted(view);
  const ground = view.ground === 'page' ? '' : nameOf(GROUNDS, view.ground).toLowerCase();
  if (view.group === 'card')
    return ['Tool card', nameOf(SIZES, view.size), ground].filter(Boolean).join(' · ');
  return [
    shown.variant,
    nameOf(FORMS, shown.form),
    nameOf(SIZES, shown.size),
    shown.form === 'icon' ? '' : `${LABELS.find(([id]) => id === shown.label)![1]} text`,
    shown.line === 'none' ? '' : shown.line,
    shown.state === 'rest' ? '' : shown.state,
    ground,
  ]
    .filter(Boolean)
    .join(' · ');
};

/** The settings of the selected view. */
function ViewSettings({ view, onChange }: { view: View; onChange: (next: View) => void }) {
  const set = (key: keyof Config | 'size') => (value: string) =>
    onChange({ ...view, [key]: value });
  const single = view.group === 'single';
  const place = (
    <>
      <Choice label="As" options={GROUPS} value={view.group} onChange={set('group')} />
      <Choice label="Ground" options={GROUNDS} value={view.ground} onChange={set('ground')} />
    </>
  );
  if (!single)
    return (
      <div className="lab-control-group" role="group" aria-label="Tool card">
        {place}
        <Choice label="Size" options={SIZES} value={view.size} onChange={set('size')} />
      </div>
    );
  // Every line is always on offer, so that none is hidden without a reason: choosing one makes the button one that can carry it.
  const chooseLine = (line: string) => {
    if (lineFits(line, view.variant, view.form)) return onChange({ ...view, line });
    // A section icon is inverted while it is the current one (scroll), quiet while the pointer rests on it (dwell).
    const own = lineFits(line, view.variant, 'icon');
    const variant = own ? view.variant : line === 'scroll' ? 'solid' : 'ghost';
    onChange({ ...view, line, form: 'icon', variant });
  };
  const shown = fitted(view);
  return (
    <>
      <div className="lab-control-group" role="group" aria-label="Button">
        {place}
        <Choice
          label="Variant"
          options={VARIANTS.map((v) => [v, v] as const)}
          value={view.variant}
          onChange={set('variant')}
        />
        <Choice label="Form" options={FORMS} value={view.form} onChange={set('form')} />
        <Choice label="Size" options={SIZES} value={view.size} onChange={set('size')} />
        <Choice label="Line" options={LINES} value={shown.line} onChange={chooseLine} />
        <Choice
          label="State"
          options={INTERACTIONS.filter(([state]) => stateFits(state, shown.line))}
          value={shown.state}
          onChange={set('state')}
        />
      </div>
      {view.form !== 'icon' && (
        <div className="lab-control-group" role="group" aria-label="Length">
          <Choice
            label="Text"
            options={LABELS.map(([id, name]) => [id, name] as const)}
            value={view.label}
            onChange={set('label')}
          />
          <Choice
            label="Beyond it"
            options={OVERFLOWS}
            value={view.overflow}
            onChange={set('overflow')}
          />
        </div>
      )}
    </>
  );
}

export function ButtonBench() {
  return (
    <Bench
      name="Button"
      first={[FIRST]}
      summary={summary}
      settings={(current, onChange) => <ViewSettings view={current} onChange={onChange} />}
      draw={(current) => <Configured config={fitted(current)} />}
      ground={(current) => groundImage(current.ground)}
      note={
        'floating: only over content, white with a shadow. Scroll and dwell: icon only, not primary, danger or floating; choosing one changes the button to fit. Working: rest or focus. Dwell: rest or hover. "!" marks a value off the 4 px grid; widths the text decides and 2 px strokes are not measured against it.'
      }
    />
  );
}
