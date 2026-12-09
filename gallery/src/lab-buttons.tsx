import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Button, IconButton, Switch } from '@lun-ds/ui';
import { Force } from './live';

/*
 * The button study of the showcase (owner, 2026-11-28): every variant with and without an icon (before, after, alone), every state,
 * the icon button with the lines it can carry, the four sizes, and the inner and outer spacing measured live. What was approved
 * here is in the package now.
 */

export const VARIANTS = ['primary', 'solid', 'ghost', 'danger', 'text', 'floating'] as const;
export type Variant = (typeof VARIANTS)[number];
export const FORMS = [
  ['text', 'Text'],
  ['before', 'Icon before'],
  ['after', 'Icon after'],
  ['icon', 'Icon only'],
] as const;
export type Form = (typeof FORMS)[number][0];
export const STATES = ['rest', 'hover', 'focus-visible', 'pressed', 'pending'] as const;
export const SIZES = [
  ['xs', 'XS'],
  ['s', 'S'],
  ['m', 'M'],
  ['l', 'L'],
] as const;

/** One button in a variant, form and state. */
export function Sample({
  variant,
  form,
  state = 'rest',
}: {
  variant: Variant;
  form: Form;
  state?: string;
}) {
  const pending = state === 'pending';
  const button =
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
      >
        {form === 'after' ? 'Next' : 'Export'}
      </Button>
    );
  return state === 'rest' || pending ? button : <Force state={state}>{button}</Force>;
}

/** The inner and outer measures of a size, read from the buttons it draws. */
function Measures({ scope }: { scope: RefObject<HTMLDivElement | null> }) {
  const [rows, setRows] = useState<[string, string][]>([]);
  useLayoutEffect(() => {
    const box = scope.current;
    if (!box) return;
    const text = box.querySelector<HTMLElement>('[data-measure="before"] .ui-button');
    const icon = box.querySelector<HTMLElement>('[data-measure="icon"] .ui-button');
    const group = box.querySelector<HTMLElement>('[data-measure="group"]');
    const groups = box.querySelector<HTMLElement>('[data-measure="groups"]');
    if (!text || !icon || !group || !groups) return;
    const style = getComputedStyle(text);
    const image = text.querySelector<HTMLElement>('.ui-icon');
    const px = (value: number) => `${Math.round(value * 10) / 10} px`;
    const next: [string, string][] = [
      ['Height', px(text.getBoundingClientRect().height)],
      ['Inset at the icon', style.paddingLeft],
      ['Inset at the text', style.paddingRight],
      ['Icon', px(image?.getBoundingClientRect().width ?? 0)],
      ['Icon to text', style.columnGap],
      ['Icon button', px(icon.getBoundingClientRect().width)],
      ['Between buttons', getComputedStyle(group).columnGap],
      ['Between groups', getComputedStyle(groups).columnGap],
    ];
    // Measured after every render, set only when a value changed: otherwise the measure would render itself again and again.
    setRows((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
  });
  return (
    <dl className="lab-button-measures">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SizeRow({ density, label }: { density: string; label: string }) {
  const scope = useRef<HTMLDivElement>(null);
  return (
    <div className="lab-button-size" data-density={density} ref={scope}>
      <strong>{label}</strong>
      <div className="lab-button-groups" data-measure="groups">
        <div className="lab-button-group" data-measure="group">
          <span data-measure="before">
            <Sample variant="ghost" form="before" />
          </span>
          <Sample variant="solid" form="text" />
        </div>
        <div className="lab-button-group">
          <Sample variant="text" form="text" />
          <span data-measure="icon">
            <Sample variant="ghost" form="icon" />
          </span>
        </div>
      </div>
      <Measures scope={scope} />
    </div>
  );
}

/** The gaps a line leaves to the content, measured from the buttons of a size: lines sit on the edge and take no room. */
function LineGaps() {
  const [rows, setRows] = useState<[string, string][]>([]);
  const list = useRef<HTMLDListElement>(null);
  useLayoutEffect(() => {
    // The row is read from the list's own parent: a parent's ref is not set yet when a child's layout effect runs.
    const box = list.current?.parentElement;
    if (!box) return;
    // Measured again whenever the row changes size: fonts and the line's own layout come in after the first paint.
    const watch = new ResizeObserver(() => measure(box));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  function measure(box: HTMLElement) {
    const square = box.querySelector<HTMLElement>('[data-measure="scroll"] .ui-icon-button');
    const line = box.querySelector<HTMLElement>('[data-measure="scroll"] .shell-section-line');
    const working = box.querySelector<HTMLElement>('[data-measure="working"] .ui-button');
    if (!square || !line || !working) return;
    const icon = square.querySelector('.ui-icon')!.getBoundingClientRect();
    const text = working.querySelector('span')!.getBoundingClientRect();
    const outer = working.getBoundingClientRect();
    // The working line is a pseudo-element: its place is where it ends above the foot.
    const drawn = getComputedStyle(working, '::before');
    const lane = parseFloat(drawn.bottom) + parseFloat(drawn.height);
    const px = (value: number) => `${Math.round(value * 10) / 10} px`;
    const next: [string, string][] = [
      ['Square', px(square.getBoundingClientRect().width)],
      ['Icon', px(icon.width)],
      ['Icon to scroll line', px(line.getBoundingClientRect().left - icon.right)],
      ['Text line', px(text.height)],
      ['Text to working line', px(outer.bottom - lane - text.bottom)],
    ];
    setRows(next);
  }
  return (
    <dl className="lab-button-measures" data-always ref={list}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function LineRow({ density, label }: { density: string; label: string }) {
  return (
    <div className="lab-button-size" data-density={density}>
      <strong>{label}</strong>
      <div className="lab-button-group">
        <IconButton icon="message-circle" label={`Comments, ${label}`} variant="solid" />
        <span data-measure="scroll">
          <LinedIcon
            line={
              <span className="shell-section-line" aria-hidden="true">
                <span className="shell-section-progress" style={{ transform: 'scaleY(0.5)' }} />
              </span>
            }
          >
            <IconButton
              icon="message-circle"
              label={`Comments, ${label}, scrolled 50 %`}
              variant="solid"
            />
          </LinedIcon>
        </span>
        <IconButton
          icon="message-circle"
          label={`Comments, ${label}, working`}
          variant="ghost"
          isPending
        />
        <span data-measure="working">
          <Sample variant="ghost" form="before" state="pending" />
        </span>
      </div>
      <LineGaps />
    </div>
  );
}

/** An icon button with the line the Peek draws on its section icons: scroll position, or the dwell that fills once. */
export function LinedIcon({ children, line }: { children: ReactNode; line: ReactNode }) {
  return (
    <span className="shell-section-icon lab-lined">
      {children}
      {line}
    </span>
  );
}

export function ButtonStudy() {
  const [grid, setGrid] = useState(false);
  const [measures, setMeasures] = useState(false);
  const [dwell, setDwell] = useState(0);
  return (
    <div
      className="lab-button-study"
      data-grid={grid || undefined}
      data-measures={measures || undefined}
    >
      <div className="lab-button-controls">
        <Switch isSelected={measures} onChange={setMeasures}>
          Show measures
        </Switch>
        <Switch isSelected={grid} onChange={setGrid}>
          Show 4 px grid
        </Switch>
      </div>
      <p className="lab-button-note">
        The package's buttons: every height, inset, icon and gap a multiple of 4 px. Heights 24, 32,
        36 and 40 px; an icon button has that height on all four sides; the icon is as high as the
        text line.
      </p>

      <section aria-label="Variants and forms">
        <h4>Variants and forms</h4>
        <table className="lab-button-matrix">
          <thead>
            <tr>
              <th scope="col">Variant</th>
              {FORMS.map(([id, label]) => (
                <th key={id} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VARIANTS.map((variant) => (
              <tr key={variant}>
                <th scope="row">{variant}</th>
                {FORMS.map(([form]) => (
                  <td key={form}>
                    <Sample variant={variant} form={form} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="States">
        <h4>States</h4>
        <table className="lab-button-matrix">
          <thead>
            <tr>
              <th scope="col">State</th>
              {VARIANTS.map((variant) => (
                <th key={variant} scope="col">
                  {variant}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {STATES.map((state) => (
              <tr key={state}>
                <th scope="row">{state === 'pending' ? 'pending (working line)' : state}</th>
                {VARIANTS.map((variant) => (
                  <td key={variant}>
                    <Sample variant={variant} form="before" state={state} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="Icon buttons">
        <h4>Icon buttons</h4>
        <div className="lab-button-icons">
          <figure>
            <IconButton icon="message-circle" label="Comments" variant="text" />
            <figcaption>Plain</figcaption>
          </figure>
          <figure>
            <IconButton icon="message-circle" label="Comments, current" variant="solid" />
            <figcaption>Current (inverted)</figcaption>
          </figure>
          {[0.3, 0.7].map((share) => (
            <figure key={share}>
              <LinedIcon
                line={
                  <span className="shell-section-line" aria-hidden="true">
                    <span
                      className="shell-section-progress"
                      style={{ transform: `scaleY(${share})` }}
                    />
                  </span>
                }
              >
                <IconButton
                  icon="message-circle"
                  label={`Comments, scrolled ${share * 100} %`}
                  variant="solid"
                />
              </LinedIcon>
              <figcaption>Scroll line, {share * 100} %</figcaption>
            </figure>
          ))}
          <figure>
            <LinedIcon
              line={
                <span
                  key={dwell}
                  className="shell-section-line shell-section-charge"
                  aria-hidden="true"
                >
                  <span className="shell-section-progress" />
                </span>
              }
            >
              <IconButton icon="message-circle" label="Comments, resting" variant="text" />
            </LinedIcon>
            <figcaption>
              Dwell line (fills once){' '}
              <Button variant="text" onPress={() => setDwell(dwell + 1)}>
                Replay
              </Button>
            </figcaption>
          </figure>
          <figure>
            <IconButton icon="message-circle" label="Comments, working" variant="ghost" isPending />
            <figcaption>Working line (while it runs)</figcaption>
          </figure>
        </div>
      </section>

      <section aria-label="Lines inside the button">
        <h4>Lines inside the button</h4>
        <p className="lab-button-note">
          A line lies inside the button and takes no room: icon and text stay where they are when it
          comes and goes. From the edge inwards: 2 px of button surface (1 px in XS), the 2 px line,
          then what the margin leaves free. Its ends stay 4 px from the edges. Scroll and dwell line
          at the end edge, working line at the foot, each in its track.
        </p>
        <div className="lab-button-sizes lab-button-lines">
          {SIZES.map(([density, label]) => (
            <LineRow key={density} density={density} label={label} />
          ))}
        </div>
      </section>

      <section aria-label="Long text">
        <h4>Long text</h4>
        <p className="lab-button-note">
          A button grows with its text up to the width of its place. Beyond that it either cuts the
          text with an ellipsis (one line, for bars and rows) or wraps it (forms and dialogs): each
          further line adds one text line, so the height stays on the grid, and the icon stays in
          the middle of all lines. Drag the corner of the box to narrow it.
        </p>
        <div className="lab-button-long">
          <div>
            <Button variant="ghost" icon="download" truncate>
              Export the selected rows as a table for the archive
            </Button>
          </div>
          <div>
            <Button variant="solid" icon="download">
              Export the selected rows as a table for the archive
            </Button>
          </div>
          <div>
            <Button variant="primary">Export</Button>
          </div>
        </div>
      </section>

      <section aria-label="Sizes and spacing">
        <h4>Sizes and spacing</h4>
        <div className="lab-button-sizes">
          {SIZES.map(([density, label]) => (
            <SizeRow key={density} density={density} label={label} />
          ))}
        </div>
      </section>
    </div>
  );
}
