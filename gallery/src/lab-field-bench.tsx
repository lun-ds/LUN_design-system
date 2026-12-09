import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Button as AriaButton,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Text,
  TextArea,
  TextField,
} from 'react-aria-components';
import { Button, Checkbox, Icon, RowGroup, Stack, Switch } from '@lun-ds/ui';
import { Bench, Choice, type Options } from './lab-bench';
import { SIZES } from './lab-buttons';

/*
 * Fields and facts on the Lab's bench (owner, 2026-11-30), to be decided by eye before the package. Decided: the name moves up into a
 * place that is kept (S22). To look at: the error as a red line in the line lane, the select that grows in place (LUN-11.7), the
 * multi-line field with its grip and the scroll line, facts in groups, and the form they make together. Lab only.
 */

const ELEMENTS = [
  ['text', 'Text field'],
  ['multiline', 'Multi-line field'],
  ['select', 'Select'],
  ['fact', 'Fact'],
  ['molecule', 'Molecule (a form)'],
] as const;
const VALUES = [
  ['empty', 'Empty'],
  ['filled', 'Filled'],
  ['long', 'Long (scrolls)'],
] as const;
const SITUATIONS = [
  ['normal', 'Normal'],
  ['error', 'Error'],
  ['working', 'Working'],
] as const;
/* One layout for facts, and what lies on grey in it (owner, 2026-12-01): the three with one line share their grid, so a change of
   grey moves no text. */
const FACTS = [
  ['both', 'Name and value on grey'],
  ['name', 'Name on grey'],
  ['none', 'No grey'],
  ['above', 'Two lines'],
] as const;
const PLACES = [
  ['end', 'Values at the end'],
  ['column', 'Values in one column'],
] as const;
const COUNTS = [
  ['one', 'One fact'],
  ['many', 'Two groups of three'],
] as const;
const LISTS = [
  ['short', '3 options'],
  ['long', '12 options (scrolls)'],
] as const;
/* Several out of the list (owner, 2026-11-30): a checkbox per row; the closed box says the names while they fit, else how many. */
const PICKS = [
  ['one', 'One'],
  ['many', 'Several'],
] as const;
/* A quiet line under a field that says what is wanted. It is no message: an error leaves it as it is. */
const HINTS = [
  ['none', 'None'],
  ['short', 'Short'],
  ['long', 'Long (wraps)'],
] as const;
const HINT = {
  none: '',
  short: 'Shown in the list of exports',
  long: 'Shown in the list of exports and in the name of the file you download. You can change it later.',
};
const NAMINGS = [
  ['plain', 'Short names'],
  ['long', 'Long names (wrap)'],
] as const;
/* The room a window leaves under the select: the Lab draws the window's edge around it. */
const EDGES = [
  ['free', 'No window edge'],
  ['little', 'Little room below'],
  ['none', 'At the bottom edge'],
] as const;
const LONG_NAMES = [
  'English (United Kingdom), as used in the archive',
  'German',
  'Portuguese (Brazil), checked by the reading group of May',
];
const GROUNDS = [
  ['page', 'On the page'],
  ['card', 'On a card'],
] as const;
const INTERACTIONS = [
  ['rest', 'rest'],
  ['hover', 'hover'],
  ['focus', 'focus'],
  ['open', 'open (select)'],
] as const;
const WIDTHS = [
  ['160', '160 px'],
  ['240', '240 px'],
  ['320', '320 px'],
] as const;
const LANGUAGES = [
  'English',
  'German',
  'Italian',
  'French',
  'Spanish',
  'Dutch',
  'Danish',
  'Swedish',
  'Polish',
  'Czech',
  'Finnish',
  'Greek',
];

type View = {
  id: number;
  size: string;
  element: string;
  value: string;
  situation: string;
  fact: string;
  place: string;
  count: string;
  list: string;
  pick: string;
  hint: string;
  naming: string;
  edge: string;
  ground: string;
  state: string;
  width: string;
};
const BASE: Omit<View, 'id'> = {
  size: 'm',
  element: 'text',
  value: 'empty',
  situation: 'normal',
  fact: 'above',
  place: 'end',
  count: 'one',
  list: 'short',
  pick: 'one',
  hint: 'none',
  naming: 'plain',
  edge: 'free',
  ground: 'page',
  state: 'rest',
  width: '240',
};
const views = (...list: Partial<View>[]): View[] =>
  list.map((view, index) => ({ ...BASE, ...view, id: index + 1 }));

/* One set of views per question the owner decides by eye. First the sub-category in hand: the text field, with its states. */
const TEXT_VIEWS = views(
  { hint: 'short' },
  { value: 'filled', state: 'focus', hint: 'short' },
  { value: 'filled', situation: 'working', hint: 'short' },
  { value: 'filled', situation: 'error', hint: 'short' },
  { value: 'filled', hint: 'long' },
  { value: 'filled' },
);
const ERROR_VIEWS = views(
  ...[
    { value: 'filled' },
    { value: 'filled', state: 'focus' },
    {},
    { element: 'multiline', value: 'filled' },
    { element: 'select', value: 'filled' },
    { element: 'select', value: 'filled', state: 'focus' },
  ].map((view) => ({ ...view, situation: 'error' })),
);
const SEVERAL = { element: 'select', pick: 'many', value: 'filled', list: 'long' };
const SELECT_VIEWS = views(
  { element: 'select', value: 'filled', hint: 'short' },
  { element: 'select', value: 'filled', state: 'hover' },
  { element: 'select', value: 'filled', list: 'long', state: 'open' },
  { ...SEVERAL, state: 'open' },
  { ...SEVERAL },
  { element: 'select', value: 'filled', naming: 'long', state: 'open' },
  { element: 'select', value: 'filled', list: 'long', state: 'open', edge: 'little' },
  { element: 'select', value: 'filled', list: 'long', state: 'open', edge: 'none' },
  { element: 'select', value: 'filled', situation: 'error', hint: 'short' },
);
const MULTILINE_VIEWS = views(
  ...[
    { value: 'empty', hint: 'short' },
    { value: 'filled' },
    { value: 'long' },
    { value: 'long', state: 'focus' },
    { value: 'long', situation: 'working' },
    { value: 'long', situation: 'error', hint: 'short' },
  ].map((view) => ({ ...view, element: 'multiline', width: '320' })),
);
const FACT = { element: 'fact', count: 'many', width: '320' };
const FACT_VIEWS = views(
  ...PLACES.flatMap(([place]) =>
    ['both', 'name', 'none'].map((fact) => ({ ...FACT, fact, place })),
  ),
  { ...FACT, fact: 'above' },
);
const GROUND_VIEWS = views(
  ...GROUNDS.map(([ground]) => ({ element: 'molecule', ground, width: '320' })),
);
/* One form in every size: the look of the parts together, and the open question of how far fields stand apart. */
const FORM_VIEWS = views(...SIZES.map(([size]) => ({ element: 'molecule', size, width: '320' })));
const FOCUS_VIEWS = views(
  { value: 'filled' },
  { value: 'filled', state: 'focus' },
  { value: 'filled', situation: 'working' },
  { element: 'select', value: 'filled', state: 'focus' },
  { element: 'multiline', value: 'filled', state: 'focus' },
  { state: 'focus' },
);

/** Where a scrolling element stands: `at` from 0 to 1, and the share of its content that shows. Null while everything fits. */
type Scrolled = { at: number; share: number };
function useScrolled<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [scrolled, setScrolled] = useState<Scrolled | null>(null);
  const read = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    const room = element.scrollHeight - element.clientHeight;
    const next =
      room > 1
        ? {
            at: Math.min(1, element.scrollTop / room),
            share: element.clientHeight / element.scrollHeight,
          }
        : null;
    setScrolled((now) => (now?.at === next?.at && now?.share === next?.share ? now : next));
  }, []);
  useLayoutEffect(() => {
    read();
  });
  return { ref, scrolled, read };
}

/**
 * The scrollbar of a field or a list (owner, 2026-11-30), in place of the browser's: LUN's slim bar (LUN-11.76) upright. Its thumb is
 * as long as the share that shows and is dragged; a press beside it brings it there. Keys scroll the content itself, so it is hidden
 * from a screen reader, as a browser's is.
 */
function ScrollBar({
  target,
  scrolled,
}: {
  target: RefObject<HTMLElement | null>;
  scrolled: Scrolled | null;
}) {
  const drag = useRef<{ y: number; top: number; per: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  if (!scrolled) return null;
  return (
    <span
      className="lab-scroll-bar"
      aria-hidden="true"
      data-dragging={dragging || undefined}
      onWheel={(event) => {
        target.current!.scrollTop += event.deltaY;
      }}
      onPointerDown={(event) => {
        // The focus stays where it is: in the field, or in the open list.
        event.preventDefault();
        const bar = event.currentTarget;
        const thumb = bar.firstElementChild as HTMLElement;
        const area = target.current!;
        bar.setPointerCapture(event.pointerId);
        // Screen px for one px of the bar, whatever the bench's zoom, and content px for one px of the thumb's way.
        const scale = bar.getBoundingClientRect().height / bar.offsetHeight;
        const way = Math.max(1, bar.offsetHeight - thumb.offsetHeight);
        const per = (area.scrollHeight - area.clientHeight) / way / scale;
        const at = thumb.getBoundingClientRect();
        if (event.clientY < at.top || event.clientY > at.bottom)
          area.scrollTop += (event.clientY - (at.top + at.bottom) / 2) * per;
        drag.current = { y: event.clientY, top: area.scrollTop, per };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        const from = drag.current;
        if (from) target.current!.scrollTop = from.top + (event.clientY - from.y) * from.per;
      }}
      onLostPointerCapture={() => {
        drag.current = null;
        setDragging(false);
      }}
    >
      <span style={{ '--share': scrolled.share, '--at': scrolled.at } as CSSProperties} />
    </span>
  );
}

type FieldProps = {
  view: View;
  done: boolean;
  kind: 'text' | 'multiline' | 'select';
  name: string;
  initial: string;
};

const MIN_LINES = 2;
const AUTO_LINES = 6;
const MAX_LINES = 16;
const within = (lines: number, max: number) => Math.min(max, Math.max(MIN_LINES, lines));

/**
 * The multi-line box. It grows with its text from two lines to six; the grip sets another height, in whole lines so the grid holds, by
 * pointer or arrow keys. A double press on the grip, or Enter, lets the height follow the text again. What does not fit scrolls, with
 * the slim scrollbar.
 */
function Notes({ name }: { name: string }) {
  const { ref, scrolled, read } = useScrolled<HTMLTextAreaElement>();
  const [needed, setNeeded] = useState(MIN_LINES);
  const [chosen, setChosen] = useState<number | null>(null);
  const drag = useRef<{ y: number; lines: number; step: number } | null>(null);
  const lines = chosen ?? within(needed, AUTO_LINES);
  useLayoutEffect(() => {
    const area = ref.current;
    if (!area) return;
    const { height } = area.style;
    const top = area.scrollTop;
    area.style.height = '0px';
    const next = Math.round(area.scrollHeight / parseFloat(getComputedStyle(area).lineHeight));
    area.style.height = height;
    area.scrollTop = top;
    setNeeded(next);
  });
  return (
    <div className="lab-field-box lab-notes">
      <TextArea
        ref={ref}
        className="lab-field-input"
        rows={MIN_LINES}
        onScroll={read}
        style={{ height: `calc(var(--button-line) * ${lines})` }}
      />
      <ScrollBar target={ref} scrolled={scrolled} />
      <span
        className="lab-grip"
        role="slider"
        tabIndex={0}
        aria-label={`Height of ${name}, in lines`}
        aria-orientation="vertical"
        aria-valuemin={MIN_LINES}
        aria-valuemax={MAX_LINES}
        aria-valuenow={lines}
        aria-keyshortcuts="Enter"
        onDoubleClick={() => setChosen(null)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            setChosen(null);
          }
          const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
          if (!by) return;
          event.preventDefault();
          setChosen(within(lines + by, MAX_LINES));
        }}
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          const area = ref.current!;
          // One text line as it is on screen, whatever the bench's zoom.
          const step = area.getBoundingClientRect().height / lines;
          drag.current = { y: event.clientY, lines, step };
        }}
        onPointerMove={(event) => {
          const from = drag.current;
          if (!from) return;
          const by = Math.round((event.clientY - from.y) / from.step);
          // A press that moves less than a line chooses no height of its own.
          if (by || chosen !== null) setChosen(within(from.lines + by, MAX_LINES));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        <svg viewBox="0 0 8 8" aria-hidden="true">
          <path d="M7 1 1 7M7 5 5 7" />
        </svg>
      </span>
    </div>
  );
}

/** Several values in the closed box: their names while they fit the line, else how many there are. */
function Values({ names }: { names: string[] }) {
  const whole = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const text = whole.current!;
    setFits(text.offsetWidth <= text.parentElement!.clientWidth);
  });
  return (
    <span className="lab-field-input lab-field-value">
      <span ref={whole} className="lab-field-measure" aria-hidden="true">
        {names.join(', ')}
      </span>
      {fits || names.length < 2 ? names.join(', ') : `${names.length} languages`}
    </span>
  );
}

const SEVERAL_MARK = '|';
const MOST_ROWS = 5;
const FEWEST_ROWS = 3;
type Place = { up: boolean; rows: number; foot: number };

/**
 * Where the open list goes (owner, 2026-12-01). It grows down, as many rows as fit, five at most. Fits not even three, or all there
 * are, and there is more room above, it grows up. The window is the one the Lab draws; without one there is room.
 */
function placeOf(trigger: HTMLElement, options: number): Place {
  const frame = trigger.closest<HTMLElement>('.lab-window');
  if (!frame) return { up: false, rows: MOST_ROWS, foot: 0 };
  const box = trigger.getBoundingClientRect();
  const edge = frame.getBoundingClientRect();
  const row = trigger.offsetHeight;
  const scale = box.height / row;
  // What a side holds besides the box itself: the list's own 4 px, and 4 px to the edge for the shadow.
  const rowsIn = (room: number) => Math.floor((room / scale - 8) / row);
  const below = rowsIn(edge.bottom - box.bottom);
  const above = rowsIn(box.top - edge.top);
  const up = below < Math.min(FEWEST_ROWS, options) && above > below;
  const field = trigger.parentElement!;
  return {
    up,
    rows: Math.max(1, Math.min(MOST_ROWS, up ? above : below)),
    // Growing up, the surface stands on the foot of the box, whatever stands under it.
    foot: field.offsetHeight - trigger.offsetTop - row,
  };
}

/**
 * The select of LUN-11.7: the field itself grows downward and holds the options, over what stands below and without moving it. The
 * chosen option is inverted. Arrows and Enter choose, Escape closes.
 */
function Grow({
  view,
  name,
  value,
  onChange,
  shared,
}: {
  view: View;
  name: string;
  value: string;
  onChange: (next: string) => void;
  shared: Record<string, unknown>;
}) {
  const forced = view.state === 'open';
  const [open, setOpen] = useState(forced);
  const [asked, setAsked] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const hint = useId();
  const [place, setPlace] = useState<Place>({ up: false, rows: MOST_ROWS, foot: 0 });
  const { ref, scrolled, read } = useScrolled<HTMLDivElement>();
  const options =
    view.naming === 'long' ? LONG_NAMES : view.list === 'long' ? LANGUAGES : LANGUAGES.slice(0, 3);
  // Measured as it opens. shortcut: not again while it stays open; the package follows the window's size and scrolling.
  useLayoutEffect(() => {
    if (!open) return;
    const next = placeOf(trigger.current!, options.length);
    setPlace((now) =>
      now.up === next.up && now.rows === next.rows && now.foot === next.foot ? now : next,
    );
  });
  const many = view.pick === 'many';
  // The Lab keeps several values as one text, in the order of the list; a name may hold a comma.
  const chosen = value ? value.split(SEVERAL_MARK) : [];
  const show = () => {
    setAsked(true);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const row = (
    <>
      <Values names={chosen} />
      <Icon name={open ? 'chevron-up' : 'chevron-down'} />
    </>
  );
  return (
    <div
      {...shared}
      className="lab-field"
      data-open={open || undefined}
      // A select's name moves up with a choice and only with it: without one it stands in the box, open or closed.
      data-up={value ? true : undefined}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setOpen(false);
      }}
      // Before the list hears it: with several values its own Escape would clear them.
      onKeyDownCapture={(event) => {
        if (open && event.key === 'Escape') {
          event.stopPropagation();
          close();
        }
      }}
    >
      <span className="lab-field-label" aria-hidden="true">
        {name}
      </span>
      <AriaButton
        ref={trigger}
        className="lab-field-box"
        aria-label={chosen.length ? `${name}: ${chosen.join(', ')}` : name}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-describedby={view.hint !== 'none' ? hint : undefined}
        onPress={show}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') show();
        }}
      >
        {row}
      </AriaButton>
      {view.hint !== 'none' && (
        <span id={hint} className="lab-field-hint">
          {HINT[view.hint as keyof typeof HINT]}
        </span>
      )}
      {open && (
        <div
          className="lab-grown"
          tabIndex={-1}
          data-up={place.up || undefined}
          style={
            {
              '--lab-rows': place.rows,
              ...(place.up && { top: 'auto', bottom: place.foot }),
            } as CSSProperties
          }
        >
          <AriaButton className="lab-field-box" aria-label={`Close ${name}`} onPress={close}>
            {row}
          </AriaButton>
          <div className="lab-grown-list">
            <ListBox
              ref={ref}
              className="lab-options"
              aria-label={name}
              autoFocus={asked ? true : undefined}
              selectionMode={many ? 'multiple' : 'single'}
              selectedKeys={chosen}
              onScroll={read}
              onSelectionChange={(keys) => {
                const next = options.filter((option) => keys === 'all' || keys.has(option));
                // Several stay open for the next one; one closes with its choice.
                if (many) onChange(next.join(SEVERAL_MARK));
                else {
                  if (next[0]) onChange(next[0]);
                  close();
                }
              }}
            >
              {options.map((option) => (
                <ListBoxItem
                  key={option}
                  id={option}
                  textValue={option}
                  className="lab-option"
                  data-several={many || undefined}
                >
                  <span>{option}</span>
                  {many ? (
                    <span className="lab-option-box">
                      {chosen.includes(option) && <Icon name="check" />}
                    </span>
                  ) : (
                    chosen.includes(option) && <Icon name="check" />
                  )}
                </ListBoxItem>
              ))}
            </ListBox>
            <ScrollBar target={ref} scrolled={scrolled} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * One field: its name, and the box a value is written or chosen in. The name stands in the empty box and moves above it with the first
 * value; emptied, it comes back only when focus leaves (S22). An error is the red line, and it stays while the person types: only the
 * system says that the problem is solved ("Finish" in the bar).
 */
function Field({ view, done, kind, name, initial }: FieldProps) {
  const [value, setValue] = useState(initial);
  const [held, setHeld] = useState(Boolean(initial));
  const change = (next: string) => {
    setValue(next);
    if (next) setHeld(true);
  };
  const error = view.situation === 'error' && !done;
  const shared = {
    'data-up': Boolean(value) || held || undefined,
    'data-error': error || undefined,
    'data-working': view.situation === 'working' && !done ? 'running' : undefined,
    'data-hover': view.state === 'hover' || undefined,
    'data-focus': view.state === 'focus' || undefined,
  };
  if (kind === 'select')
    return <Grow view={view} name={name} value={value} onChange={change} shared={shared} />;
  return (
    <TextField
      {...shared}
      className="lab-field"
      value={value}
      onChange={change}
      onBlur={() => {
        if (!value) setHeld(false);
      }}
      isInvalid={error}
    >
      <Label className="lab-field-label">{name}</Label>
      {kind === 'multiline' ? (
        <Notes name={name} />
      ) : (
        <div className="lab-field-box">
          <Input className="lab-field-input" />
        </div>
      )}
      {view.hint !== 'none' && (
        <Text slot="description" className="lab-field-hint">
          {HINT[view.hint as keyof typeof HINT]}
        </Text>
      )}
    </TextField>
  );
}

const FACT_GROUPS = [
  {
    title: 'File',
    rows: [
      ['Created', '12 November 2026'],
      ['Changed by', 'Mina Okafor'],
      ['Rows', '1 240'],
    ],
  },
  {
    title: 'Export',
    rows: [
      ['Format', 'CSV'],
      ['Size', '2.4 MB'],
      ['Folder', 'Projects / Atlas / May exports for the reading group'],
    ],
  },
] as const;

/** Values that are only read: one, or two titled groups of them. One markup for every layout. */
function Facts({ layout, place, count }: { layout: string; place: string; count: string }) {
  const many = count === 'many';
  const groups = many ? FACT_GROUPS : [{ title: '', rows: FACT_GROUPS[0].rows.slice(0, 1) }];
  return (
    <div className="lab-facts" data-fact={layout} data-place={place}>
      {groups.map((group) => (
        <section key={group.title} className="lab-facts-group">
          {many && <h3 className="lab-facts-title">{group.title}</h3>}
          <dl className="lab-fact-list">
            {group.rows.map(([name, value]) => (
              <div key={name} className="lab-fact">
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

const INITIAL = {
  text: 'Atlas export',
  multiline: 'The rows of May, with the notes of the people who read them first.',
  select: 'English',
};
const LONG = Array.from(
  { length: 4 },
  (_, index) => `${index + 1}. The rows of May, with the notes of the people who read them first.`,
).join('\n');
const NAMES = { text: 'Name', multiline: 'Notes', select: 'Language' };

function Molecule({ view, done }: { view: View; done: boolean }) {
  const part = (kind: 'text' | 'multiline' | 'select', filled: boolean) => (
    <Field
      view={view}
      done={done}
      kind={kind}
      name={NAMES[kind]}
      initial={filled ? INITIAL[kind] : ''}
    />
  );
  return (
    <Stack>
      <div className="lab-fields">
        {part('text', true)}
        {part('select', true)}
        {part('multiline', false)}
      </div>
      <Facts layout={view.fact} place={view.place} count="one" />
      <RowGroup label="Copies">
        <Checkbox label="Send by e-mail" checked onChange={() => {}} />
        <Switch defaultSelected>Save automatically</Switch>
      </RowGroup>
      <div className="ui-actions">
        <Button variant="text">Cancel</Button>
        <Button variant="solid">Export</Button>
      </div>
    </Stack>
  );
}

/** The edge of a window around a part, to show what the part does with the room it has. */
function Window({ edge, children }: { edge: string; children: ReactNode }) {
  if (edge === 'free') return <>{children}</>;
  return (
    <div className="lab-window" data-edge={edge}>
      <span className="lab-window-name">Window</span>
      {children}
    </div>
  );
}

function Configured({ view, done }: { view: View; done: boolean }) {
  const { element } = view;
  const style = { '--lab-choice-width': `${view.width}px` } as CSSProperties;
  const several = view.element === 'select' && view.pick === 'many';
  const initial = (kind: FieldProps['kind']) => {
    if (view.value === 'empty') return '';
    if (kind === 'select' && view.naming === 'long' && !several) return LONG_NAMES[0]!;
    if (several)
      return view.list === 'long' ? 'English|German|French|Spanish|Dutch|Danish' : 'English|German';
    return view.value === 'long' && kind === 'multiline' ? LONG : INITIAL[kind];
  };
  return (
    // Each configuration is drawn anew, so that a typed value never stays behind in another one.
    <div
      key={Object.values({ ...view, id: 0, size: '' }).join(' ')}
      className={`lab-choice${element === 'molecule' ? ' lab-molecule' : ''}`}
      style={style}
      data-ground={element === 'molecule' ? view.ground : undefined}
      // Room for a list shown open, which lies over whatever comes after it.
      data-room={
        element === 'select' && view.state === 'open' && view.edge === 'free' ? true : undefined
      }
    >
      <Window edge={element === 'select' ? view.edge : 'free'}>
        {element === 'molecule' ? (
          <Molecule view={view} done={done} />
        ) : element === 'fact' ? (
          <Facts layout={view.fact} place={view.place} count={view.count} />
        ) : (
          <Field
            view={view}
            done={done}
            kind={element as FieldProps['kind']}
            name={several ? 'Languages' : NAMES[element as FieldProps['kind']]}
            initial={initial(element as FieldProps['kind'])}
          />
        )}
      </Window>
    </div>
  );
}

const nameOf = (options: Options, id: string) => options.find(([key]) => key === id)?.[1] ?? id;
/* A caption says only what differs from the usual, so that three views fit side by side. */
const summary = (view: View) =>
  [
    view.element === 'molecule' ? 'Form' : nameOf(ELEMENTS, view.element),
    view.element === 'fact' ? nameOf(FACTS, view.fact) : '',
    view.element === 'fact' && view.fact !== 'above' && view.place === 'column' ? 'column' : '',
    view.element === 'molecule' && view.ground === 'card' ? nameOf(GROUNDS, view.ground) : '',
    view.element === 'molecule' || view.element === 'fact' ? '' : nameOf(VALUES, view.value),
    view.situation === 'normal' ? '' : view.situation,
    view.element === 'select' && view.pick === 'many' ? 'several' : '',
    view.state === 'open' ? 'open' : '',
    nameOf(SIZES, view.size),
    view.state === 'rest' || view.state === 'open' ? '' : view.state,
  ]
    .filter(Boolean)
    .join(' · ');

function Settings({ view, onChange }: { view: View; onChange: (next: View) => void }) {
  const set = (key: keyof View) => (value: string) => onChange({ ...view, [key]: value });
  const choice = (label: string, options: Options, key: keyof View) => (
    <Choice label={label} options={options} value={String(view[key])} onChange={set(key)} />
  );
  const { element } = view;
  const field = element !== 'fact';
  const selects = element === 'select' || element === 'molecule';
  return (
    <>
      <div className="lab-control-group" role="group" aria-label="Element">
        {choice('Element', ELEMENTS, 'element')}
        {choice('Size', SIZES, 'size')}
        {choice('Width', WIDTHS, 'width')}
        {(element === 'fact' || element === 'molecule') && choice('Fact', FACTS, 'fact')}
        {(element === 'fact' || element === 'molecule') &&
          view.fact !== 'above' &&
          choice('Values', PLACES, 'place')}
        {element === 'fact' && choice('Facts', COUNTS, 'count')}
        {field && element !== 'molecule' && choice('Value', VALUES, 'value')}
        {element !== 'fact' && element !== 'molecule' && choice('Hint', HINTS, 'hint')}
        {element === 'select' && choice('Names', NAMINGS, 'naming')}
        {element === 'select' && choice('Window', EDGES, 'edge')}
      </div>
      {field && (
        <div className="lab-control-group" role="group" aria-label="Field">
          {choice('Situation', SITUATIONS, 'situation')}
          {choice('State', INTERACTIONS, 'state')}
          {selects && choice('Options', LISTS, 'list')}
          {element === 'select' && choice('Choose', PICKS, 'pick')}
        </div>
      )}
    </>
  );
}

export function FieldBench() {
  const [done, setDone] = useState(false);
  return (
    <Bench
      name="Field"
      dimensioned={false}
      first={TEXT_VIEWS}
      comparisons={[
        { label: 'Text field', views: TEXT_VIEWS },
        { label: 'Error', views: ERROR_VIEWS },
        { label: 'Select', views: SELECT_VIEWS },
        { label: 'Multi-line', views: MULTILINE_VIEWS },
        { label: 'Facts', views: FACT_VIEWS },
        { label: 'Form on page and card', views: GROUND_VIEWS },
        { label: 'Form', views: FORM_VIEWS },
        { label: 'Focus and working', views: FOCUS_VIEWS },
      ]}
      tools={
        <Button variant="text" onPress={() => setDone(!done)}>
          {done ? 'Run again' : 'Finish'}
        </Button>
      }
      summary={summary}
      settings={(current, onChange) => <Settings view={current} onChange={onChange} />}
      draw={(current) => <Configured view={current} done={done} />}
      note={
        'One px system (see System): Dimensions shows its numbers. The fields work: type, choose, and drag the grip (or focus it and use the arrows; double press or Enter returns to the text’s height). Focus is a dark line in the line lane (S24), working takes the lane, an error is a red line that stays until "Finish", the system’s answer. A select in error keeps the ring for the keyboard: it has no caret.'
      }
    />
  );
}
