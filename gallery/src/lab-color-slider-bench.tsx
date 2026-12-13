import { useState } from 'react';
import { ColorField, Slider } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';

/*
 * ColorField and Slider on the Lab's bench (decision MD2: a part LUN lacks is built here, shown here as a demo and taken from the
 * package as alpha). Each view keeps its own value, so two views side by side can be set apart and compared. Lab only.
 */

type View = { id: number; size: string; mode: string };
const views = (...list: Omit<View, 'id'>[]): View[] =>
  list.map((view, index) => ({ ...view, id: index + 1 }));

const COLOR_MODES = [
  ['plain', 'Colour'],
  ['alpha', 'Colour with transparency'],
  ['named', 'With its name above'],
] as const;
const SLIDER_MODES = [
  ['plain', 'Number'],
  ['words', 'Value in words'],
  ['fine', 'Fine steps'],
] as const;

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;

function Settings({
  view,
  modes,
  onChange,
}: {
  view: View;
  modes: Options;
  onChange: (next: View) => void;
}) {
  return (
    <div className="lab-control-group" role="group" aria-label="Part">
      <Choice
        label="View"
        options={modes}
        value={view.mode}
        onChange={(mode) => onChange({ ...view, mode })}
      />
      <Choice
        label="Size"
        options={SIZES}
        value={view.size}
        onChange={(size) => onChange({ ...view, size })}
      />
    </div>
  );
}

const LABELS = {
  open: 'Choose a colour',
  area: 'Saturation and brightness',
  hue: 'Hue',
  transparency: 'Transparency',
};

function Colour({ mode }: { mode: string }) {
  const alpha = mode === 'alpha';
  const [value, setValue] = useState(alpha ? '#F2A65ACC' : '#F2A65A');
  return (
    <div className="lab-color-slider">
      <ColorField
        label="Colour when calm"
        showLabel={mode === 'named'}
        description={mode === 'named' ? 'Warm while a visitor is calm.' : undefined}
        value={value}
        onChange={setValue}
        alpha={alpha}
        labels={LABELS}
      />
      <p className="lab-signs-measure">Value: {value}</p>
    </div>
  );
}

function Level({ mode }: { mode: string }) {
  const [value, setValue] = useState(40);
  const [saved, setSaved] = useState<number | null>(null);
  return (
    <div className="lab-color-slider">
      <Slider
        label="Intensity of the pattern"
        value={value}
        onChange={setValue}
        onChangeEnd={setSaved}
        step={mode === 'fine' ? 0.5 : 1}
        valueText={
          mode === 'words' ? (n) => (n < 34 ? 'low' : n < 67 ? 'middle' : 'high') : undefined
        }
        formatOptions={mode === 'fine' ? { minimumFractionDigits: 1 } : undefined}
      />
      <p className="lab-signs-measure">
        Reported while it moves: {value}; once when let go: {saved ?? 'not yet'}
      </p>
    </div>
  );
}

export function ColorBench() {
  const all = views(...COLOR_MODES.map(([mode]) => ({ size: 'm', mode })));
  return (
    <Bench
      name="ColorField"
      dimensioned={false}
      first={all}
      comparisons={[
        { label: 'All views', views: all },
        ...COLOR_MODES.map(([mode, label]) => ({
          label,
          views: views(...SIZES.map(([size]) => ({ size, mode }))),
        })),
      ]}
      summary={(view) => [nameOf(COLOR_MODES, view.mode), nameOf(SIZES, view.size)].join(' · ')}
      settings={(current, onChange) => (
        <Settings view={current} modes={COLOR_MODES} onChange={onChange} />
      )}
      draw={(current) => <Colour key={current.id} mode={current.mode} />}
      note="Alpha, a part to try. The text says the colour and the swatch shows it: a press on the swatch opens the picker. A text that is no colour is taken back on leaving the field or Enter; Escape takes back what was typed."
    />
  );
}

export function SliderBench() {
  const all = views(...SLIDER_MODES.map(([mode]) => ({ size: 'm', mode })));
  return (
    <Bench
      name="Slider"
      dimensioned={false}
      first={all}
      comparisons={[
        { label: 'All views', views: all },
        ...SLIDER_MODES.map(([mode, label]) => ({
          label,
          views: views(...SIZES.map(([size]) => ({ size, mode }))),
        })),
      ]}
      summary={(view) => [nameOf(SLIDER_MODES, view.mode), nameOf(SIZES, view.size)].join(' · ')}
      settings={(current, onChange) => (
        <Settings view={current} modes={SLIDER_MODES} onChange={onChange} />
      )}
      draw={(current) => <Level key={current.id} mode={current.mode} />}
      note="Alpha, a part to try. The arrows move one step, Page Up and Page Down a tenth of the range, Home and End the ends. It reports while it moves and once more when it is let go."
    />
  );
}
