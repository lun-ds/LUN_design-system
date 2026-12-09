import { useLayoutEffect, useRef, useState } from 'react';
import { CategoryDot, Icon, Pending, SectionHeading, Splitter, StateLine } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';

/*
 * The signs and the structure atoms on the Lab's bench (owner 2026-12-03: all six in one go): the package's since the
 * owner's approval the same day; here at every size. Under each view the drawn size, read from the element. Lab only.
 */

const ATOMS = [
  ['icon', 'Icon'],
  ['dot', 'CategoryDot'],
  ['state', 'StateLine'],
  ['pending', 'Pending'],
  ['heading', 'SectionHeading'],
  ['splitter', 'Splitter'],
] as const;
type View = { id: number; size: string; atom: string };
const views = (...list: Omit<View, 'id'>[]): View[] =>
  list.map((view, index) => ({ ...view, id: index + 1 }));
const sizesOf = (atom: string) => views(...SIZES.map(([size]) => ({ size, atom })));
const ALL_VIEWS = views(...ATOMS.map(([atom]) => ({ size: 'm', atom })));

/* What the bench reads the drawn size from, and what it calls it. */
const MEASURED: Record<string, [string, string]> = {
  icon: ['.ui-icon', 'Icon'],
  dot: ['.ui-dot', 'Dot'],
  state: ['.ui-state-line:not([data-standing])', 'State with its word'],
  pending: ['.ui-pending', 'Waiting line'],
  heading: ['.ui-heading', 'Heading'],
  splitter: ['.ui-splitter', 'What can be hit'],
};

function Split() {
  const [width, setWidth] = useState(120);
  return (
    <div className="lab-signs-split" style={{ gridTemplateColumns: `${width}px auto 1fr` }}>
      <p>List</p>
      <Splitter
        label="Width of the list"
        orientation="vertical"
        value={width}
        min={80}
        max={200}
        onChange={setWidth}
        onReset={() => setWidth(120)}
      />
      <p>Object</p>
    </div>
  );
}

function Sample({ atom }: { atom: string }) {
  if (atom === 'icon')
    return (
      <div className="lab-signs-list">
        {(['file', 'search', 'pencil'] as const).map((name) => (
          <span key={name} className="lab-signs-line">
            <Icon name={name} />
            Harbour documentary
          </span>
        ))}
      </div>
    );
  if (atom === 'dot')
    return (
      <div className="lab-signs-list">
        {(['media', 'work', 'workshop', 'field', 'system'] as const).map((category) => (
          <span key={category} className="lab-signs-line">
            <CategoryDot category={category} />
            {category}
          </span>
        ))}
      </div>
    );
  if (atom === 'state')
    return (
      <div className="lab-signs-list">
        {(['open', 'done', 'checked'] as const).map((state) => (
          <span key={state} className="lab-signs-line">
            <StateLine state={state}>{state}</StateLine>
          </span>
        ))}
        {(['done', 'checked'] as const).map((state) => (
          <span key={state} className="lab-signs-entry">
            <StateLine state={state} standing />
            <span>An entry, {state}</span>
          </span>
        ))}
      </div>
    );
  if (atom === 'pending')
    return (
      <div className="lab-signs-list">
        <SectionHeading level={3}>Plugins</SectionHeading>
        <Pending active label="Reading the plugins …" />
      </div>
    );
  if (atom === 'heading')
    return (
      <div className="lab-signs-list lab-signs-section">
        <SectionHeading level={3}>Export</SectionHeading>
        <span className="lab-signs-line">Format, size and the name of the file.</span>
      </div>
    );
  return <Split />;
}

function Configured({ view }: { view: View }) {
  const box = useRef<HTMLDivElement>(null);
  const [measure, setMeasure] = useState('');
  const [selector, name] = MEASURED[view.atom]!;
  // Read after the wait of a Pending, too; offset sizes are the element's own, whatever the bench zooms.
  useLayoutEffect(() => {
    const read = () => {
      const element = box.current?.querySelector<HTMLElement>(selector);
      if (element) setMeasure(`${name}: ${element.offsetWidth} × ${element.offsetHeight} px`);
    };
    read();
    const later = setTimeout(read, 500);
    return () => clearTimeout(later);
  }, [selector, name, view.size]);
  return (
    <div ref={box} className="lab-signs">
      <Sample key={view.atom} atom={view.atom} />
      <p className="lab-signs-measure">{measure}</p>
    </div>
  );
}

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
const summary = (view: View) => [nameOf(ATOMS, view.atom), nameOf(SIZES, view.size)].join(' · ');

function Settings({ view, onChange }: { view: View; onChange: (next: View) => void }) {
  const set = (key: keyof View) => (value: string) => onChange({ ...view, [key]: value });
  const choice = (label: string, options: Options, key: keyof View) => (
    <Choice label={label} options={options} value={String(view[key])} onChange={set(key)} />
  );
  return (
    <div className="lab-control-group" role="group" aria-label="Sign">
      {choice('Atom', ATOMS, 'atom')}
      {choice('Size', SIZES, 'size')}
    </div>
  );
}

export function SignsBench() {
  return (
    <Bench
      name="Signs"
      dimensioned={false}
      first={ALL_VIEWS}
      comparisons={[
        { label: 'All six', views: ALL_VIEWS },
        ...ATOMS.map(([atom, label]) => ({ label, views: sizesOf(atom) })),
      ]}
      summary={summary}
      settings={(current, onChange) => <Settings view={current} onChange={onChange} />}
      draw={(current) => <Configured view={current} />}
      note="An icon and the line before a word are as high as a control’s text line; the dot is 8 px; a named wait stands in a row in the text colour; a splitter is at least 24 px to hit. Its tint here only shows that area."
    />
  );
}
