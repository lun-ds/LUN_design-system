import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import {
  Button,
  Icon,
  IconButton,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Select,
  Switch,
} from '@lun-ds/ui';

/*
 * The Lab's bench (owner, 2026-11-29): the views are what LUN looks like, centred on the screen; the dark bar above them is the Lab's
 * own control and no part of LUN. One view stands alone, two and three share the width, further ones start the next row. Each view is
 * configured from presets in a drawer that slides down from the bar, as an inspector over the full width. The dimensions are layers as
 * in a CAD drawing; every number is read from the drawn element, in its real px, and the zoom only magnifies the picture.
 */

const LAYERS = [
  ['margin', 'Inner margin'],
  ['size', 'Height and width'],
  ['inset', 'Insets'],
  ['content', 'Icon and text'],
  ['gap', 'Gap'],
  ['vertical', 'Vertical chain'],
  ['line', 'Line lane'],
] as const;
type Layer = (typeof LAYERS)[number][0];
const ZOOMS = [
  ['fit', 'Fit'],
  ['1', '1×'],
  ['2', '2×'],
  ['4', '4×'],
  ['8', '8×'],
] as const;

export type Options = readonly (readonly [string, string])[];

const choices = (options: Options) => options.map(([id, label]) => ({ id, label }));

/** One category of the configuration: a dropdown of its presets. */
export function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Options;
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <Select label={label} showLabel choices={choices(options)} value={value} onChange={onChange} />
  );
}

/** The dimension layers: a dropdown that stays open, each layer on or off, as the layers of a drawing. */
function LayerChoice({ chosen, onChange }: { chosen: Layer[]; onChange: (next: Layer[]) => void }) {
  return (
    <div className="ui-select lab-bench-dimensions" data-labelled data-up>
      <span className="ui-label" aria-hidden="true">
        Dimensions
      </span>
      <MenuTrigger>
        <AriaButton
          className="ui-field-box ui-select-trigger"
          aria-label={`Dimensions: ${chosen.length} of ${LAYERS.length} layers`}
        >
          <span className="ui-select-value">
            {chosen.length} of {LAYERS.length} layers
          </span>
          <Icon name="chevron-down" />
        </AriaButton>
        <Popover>
          <Menu
            aria-label="Dimension layers"
            selectionMode="multiple"
            selectedKeys={chosen}
            onSelectionChange={(keys) =>
              onChange(LAYERS.map(([id]) => id).filter((id) => keys === 'all' || keys.has(id)))
            }
          >
            {LAYERS.map(([id, label]) => (
              <MenuItem key={id} id={id} textValue={label}>
                {({ isSelected }) => (
                  <>
                    <span className="lab-bench-tick" aria-hidden="true">
                      {isSelected ? '✓' : ''}
                    </span>
                    {label}
                  </>
                )}
              </MenuItem>
            ))}
          </Menu>
        </Popover>
      </MenuTrigger>
    </div>
  );
}

/** `free`: a length the text decides, which no grid can hold. */
type Dim = {
  layer: Layer;
  axis: 'x' | 'y';
  from: number;
  to: number;
  at: number;
  edge: number;
  free?: boolean;
};
type Box = { left: number; right: number; top: number; bottom: number };
type Drawing = { dims: Dim[]; frame: { outer: Box; inner: Box } | null };

/* What a box is made of, and which of its parts is a text, whose width no grid can hold. */
const BOXES = '.ui-button, .ui-checkbox, .ui-radio, .ui-switch, .lab-field-box';
const TEXT =
  '.ui-button-label, .ui-checkbox-label, .ui-radio-text, .ui-switch-label, .lab-field-input';
const SIGNS = '.ui-icon, .ui-checkbox-box, .ui-radio-slot, .ui-switch-track';

/**
 * A stack of blocks (a molecule, a list of facts, an open select): its height and width, down its right side the chain of its blocks
 * and the gaps between them, and from its edge to the first text, when one is named.
 */
function stackDimensions(
  sheet: HTMLElement,
  stack: Element,
  parts: Element[],
  text?: Element | null,
): Drawing {
  const origin = sheet.getBoundingClientRect();
  const rect = (element: Element) => {
    const box = element.getBoundingClientRect();
    return {
      left: box.left - origin.left,
      right: box.right - origin.left,
      top: box.top - origin.top,
      bottom: box.bottom - origin.top,
    };
  };
  const outer = rect(stack);
  const blocks = parts.map(rect);
  const y = (layer: Layer, from: number, to: number, edge: number, at: number): Dim => ({
    layer,
    axis: 'y',
    from,
    to,
    at,
    edge,
  });
  const side = outer.right + 28;
  const dims: Dim[] = [
    y('size', outer.top, outer.bottom, outer.left, outer.left - 28),
    {
      layer: 'size',
      axis: 'x',
      from: outer.left,
      to: outer.right,
      at: outer.bottom + 28,
      edge: outer.bottom,
    },
    ...blocks.map((block) => y('vertical', block.top, block.bottom, outer.right, side)),
    // Blocks that touch have no gap to measure.
    ...blocks.flatMap((block, index) => {
      const before = blocks[index - 1];
      return before && block.top - before.bottom > 0.5
        ? [y('gap', before.bottom, block.top, outer.right, side)]
        : [];
    }),
  ];
  if (text) {
    // The text's own edge: behind the element's padding, which the zoom magnifies too.
    const zoom = outer.right - outer.left;
    const scale = zoom / (stack as HTMLElement).offsetWidth;
    dims.push({
      layer: 'inset',
      axis: 'x',
      from: outer.left,
      to: rect(text).left + parseFloat(getComputedStyle(text).paddingLeft) * scale,
      at: outer.top - 28,
      edge: outer.top,
    });
  }
  return { frame: null, dims };
}

/** The dimensions of a drawn element in the coordinates of its sheet: `at` is where the dimension line runs, `edge` what it measures. */
function dimensionsOf(sheet: HTMLElement): Drawing {
  const molecule = sheet.querySelector<HTMLElement>('.lab-molecule > .ui-stack');
  if (molecule) return stackDimensions(sheet, molecule, [...molecule.children]);
  const facts = sheet.querySelector('.lab-facts');
  if (facts) {
    const rows = [...facts.querySelectorAll('.lab-facts-title, .lab-fact')];
    // One fact with its name above is measured part by part, as a field is.
    const single = facts.matches("[data-fact='above']") && rows.length === 1;
    const parts = single ? [...rows[0]!.children] : rows;
    return stackDimensions(sheet, facts, parts, facts.querySelector('dt'));
  }
  const grown = sheet.querySelector('.lab-grown');
  if (grown)
    return stackDimensions(
      sheet,
      grown,
      [...grown.querySelectorAll(':scope > .lab-field-box, .lab-option')],
      grown.querySelector('.lab-option > span'),
    );
  const nothing: Drawing = { dims: [], frame: null };
  const card = sheet.querySelector<HTMLElement>('.lab-tool-card');
  const button = card ?? sheet.querySelector<HTMLElement>(BOXES);
  if (!button) return nothing;
  const content = card ? '.ui-button' : `:scope > :is(${TEXT}, ${SIGNS})`;
  const origin = sheet.getBoundingClientRect();
  const rect = (element: Element) => {
    const box = element.getBoundingClientRect();
    return {
      left: box.left - origin.left,
      right: box.right - origin.left,
      top: box.top - origin.top,
      bottom: box.bottom - origin.top,
    };
  };
  const outer = rect(button);
  const parts = [...button.querySelectorAll(content)].map(rect).sort((a, b) => a.left - b.left);
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first || !last) return nothing;
  const withText = Boolean(button.querySelector(`:scope > :is(${TEXT})`));
  // The content as one box: what stands between it and the edge is the inner margin of the four sides.
  const inner: Box = {
    left: first.left,
    right: last.right,
    top: Math.min(...parts.map((part) => part.top)),
    bottom: Math.max(...parts.map((part) => part.bottom)),
  };
  const away = 28;
  const named = button.closest('.lab-field[data-up]');
  const above = (named ? rect(named).top : outer.top) - away;
  const x = (layer: Layer, from: number, to: number, edge = outer.top, at = above): Dim => ({
    layer,
    axis: 'x',
    from,
    to,
    at,
    edge,
  });
  const y = (layer: Layer, from: number, to: number, edge: number, at: number): Dim => ({
    layer,
    axis: 'y',
    from,
    to,
    at,
    edge,
  });
  // A hint under a field: the width is then measured below it.
  const hint = button.closest('.lab-field')?.querySelector('.lab-field-hint');
  const under = hint ? rect(hint).bottom : outer.bottom;
  const dims: Dim[] = [
    y('size', outer.top, outer.bottom, outer.left, outer.left - away),
    { ...x('size', outer.left, outer.right, outer.bottom, under + away), free: withText },
    x('inset', outer.left, first.left),
    x('inset', last.right, outer.right),
    ...[...button.querySelectorAll(content)].map((element) => ({
      ...x('content', rect(element).left, rect(element).right),
      free: !card && element.matches(TEXT),
    })),
    ...parts.slice(1).map((part, index) => x('gap', parts[index]!.right, part.left)),
  ];
  // The vertical chain runs through the text; an icon button has only its icon.
  const core = rect(
    button.querySelector(card ? '.ui-button' : `:scope > :is(${TEXT})`) ??
      button.querySelector(content)!,
  );
  const side = outer.right + away;
  dims.push(
    y('vertical', outer.top, core.top, outer.right, side),
    y('vertical', core.top, core.bottom, outer.right, side),
    y('vertical', core.bottom, outer.bottom, outer.right, side),
  );
  // The line lane: from the button's edge to the inner side of the line (the surface outside it and its stroke). The margin is the
  // room left free to the content plus this lane.
  const scale = (outer.bottom - outer.top) / button.offsetHeight;
  const foot = outer.bottom + away * 2;
  const line = sheet.querySelector('.shell-section-line');
  if (line) {
    const track = rect(line);
    dims.push(
      x('line', first.right, track.left, first.bottom, foot),
      x('line', track.left, outer.right, outer.bottom, foot),
      y('line', outer.top, track.top, outer.right, side + away),
      y('line', track.bottom, outer.bottom, outer.right, side + away),
    );
  }
  if (button.hasAttribute('data-pending')) {
    // The working line is drawn by the button itself: its place is read from the pseudo-element, or none in "Today".
    const drawn = getComputedStyle(button, '::before');
    if (drawn.content !== 'none') {
      const start = parseFloat(drawn.left) * scale;
      const lane = (parseFloat(drawn.bottom) + parseFloat(drawn.height)) * scale;
      dims.push(
        y('line', core.bottom, outer.bottom - lane, outer.right, side + away),
        y('line', outer.bottom - lane, outer.bottom, outer.right, side + away),
        x('line', outer.left, outer.left + start, outer.bottom, foot),
        x('line', outer.right - parseFloat(drawn.right) * scale, outer.right, outer.bottom, foot),
      );
    }
  }
  // A field whose name stands above its box: the name's line and the gap down to the box.
  const field = button.closest('.lab-field[data-up]');
  const name = field?.querySelector('.lab-field-label');
  if (name) {
    const line = rect(name);
    dims.push(
      y('vertical', line.top, line.bottom, outer.right, side),
      y('vertical', line.bottom, outer.top, outer.right, side),
    );
  }
  if (hint) dims.push(y('vertical', outer.bottom, under, outer.right, side));
  return { dims, frame: { outer, inner } };
}

const real = (length: number, zoom: number) => Math.round((length / zoom) * 10) / 10;
/** A multiple of --space-1. A stroke is a line, not a measure of the grid. */
const offGrid = (value: number) => Math.abs(value - Math.round(value / 4) * 4) > 0.2 && value !== 2;

/** The inner margin as in a drawing's hatching: the room between edge and content tinted, its four widths written into it. */
function InnerMargin({ frame, zoom }: { frame: NonNullable<Drawing['frame']>; zoom: number }) {
  const { outer, inner } = frame;
  const ring = (box: Box) => `M${box.left} ${box.top}H${box.right}V${box.bottom}H${box.left}Z`;
  const middleX = (inner.left + inner.right) / 2;
  const middleY = (inner.top + inner.bottom) / 2;
  const sides: [string, number, number, number][] = [
    ['top', inner.top - outer.top, middleX, (outer.top + inner.top) / 2],
    ['bottom', outer.bottom - inner.bottom, middleX, (inner.bottom + outer.bottom) / 2],
    ['start', inner.left - outer.left, (outer.left + inner.left) / 2, middleY],
    ['end', outer.right - inner.right, (inner.right + outer.right) / 2, middleY],
  ];
  return (
    <g data-layer="margin">
      <path className="lab-bench-margin" fillRule="evenodd" d={`${ring(outer)}${ring(inner)}`} />
      {sides.map(([id, length, x, y]) => (
        <Value key={id} value={real(length, zoom)} x={x} y={y} dy="0.35em" />
      ))}
    </g>
  );
}

/** A number of the drawing. Off the grid it is marked by colour and by a "!", never by colour alone. */
function Value({
  value,
  free = false,
  ...text
}: { value: number; free?: boolean } & React.SVGProps<SVGTextElement>) {
  const off = !free && offGrid(value);
  return (
    <text textAnchor="middle" data-off={off || undefined} {...text}>
      {value}
      {off && ' !'}
    </text>
  );
}

/** A dimension: two extension lines from the object, the line between them with a tick at each end, and the number. */
function Dimension({ dim, zoom }: { dim: Dim; zoom: number }) {
  const { axis, from, to, at, edge } = dim;
  const value = real(to - from, zoom);
  const point = (along: number, across: number) =>
    axis === 'x' ? ([along, across] as const) : ([across, along] as const);
  const line = (a: readonly [number, number], b: readonly [number, number], className?: string) => (
    <line className={className} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
  );
  const [textX, textY] = point((from + to) / 2, at);
  return (
    <g data-layer={dim.layer}>
      {line(point(from, edge), point(from, at), 'lab-bench-extension')}
      {line(point(to, edge), point(to, at), 'lab-bench-extension')}
      {line(point(from, at), point(to, at))}
      {[from, to].map((end, index) => {
        const [cx, cy] = point(end, at);
        // By place, not by position: both ends of a length of 0 are the same point.
        return <line key={index} x1={cx - 3} y1={cy + 3} x2={cx + 3} y2={cy - 3} />;
      })}
      {/* A vertical dimension reads from the foot upwards, beside its line, as in a drawing. */}
      <Value
        value={value}
        free={dim.free}
        x={textX}
        y={textY}
        dy="-4"
        transform={axis === 'y' ? `rotate(-90 ${textX} ${textY})` : undefined}
      />
    </g>
  );
}

/* The room a sheet keeps around the picture for its dimensions: 88 px at each side, 72 above and below. */
const ROOM_X = 176;
const ROOM_Y = 144;

function Sheet({
  children,
  zoom,
  layers,
  onSize,
}: {
  children: ReactNode;
  zoom: number;
  layers: Layer[];
  onSize: (width: number, height: number) => void;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const object = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<Drawing & { width: number; height: number }>({
    width: 0,
    height: 0,
    dims: [],
    frame: null,
  });
  const measure = () => {
    if (!sheet.current || !object.current) return;
    const next = {
      // offsetWidth ignores the zoom's transform, so the sheet is sized to the magnified picture.
      width: object.current.offsetWidth,
      height: object.current.offsetHeight,
      ...dimensionsOf(sheet.current),
    };
    setDrawn((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
  };
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    if (drawn.width) onSize(drawn.width, drawn.height);
  }, [drawn.width, drawn.height, onSize]);
  useLayoutEffect(() => {
    // Fonts and sizes arrive after the first paint.
    const watch = new ResizeObserver(measure);
    watch.observe(object.current!);
    return () => watch.disconnect();
  }, []);

  return (
    <figure className="lab-bench-figure">
      <div
        className="lab-bench-sheet"
        ref={sheet}
        style={{ width: drawn.width * zoom + ROOM_X, height: drawn.height * zoom + ROOM_Y }}
      >
        <div className="lab-bench-object" ref={object} style={{ transform: `scale(${zoom})` }}>
          {children}
        </div>
        <svg aria-hidden="true">
          {layers.includes('margin') && drawn.frame && (
            <InnerMargin frame={drawn.frame} zoom={zoom} />
          )}
          {drawn.dims
            .filter((dim) => layers.includes(dim.layer))
            .map((dim, index) => (
              <Dimension key={index} dim={dim} zoom={zoom} />
            ))}
        </svg>
      </div>
    </figure>
  );
}

export type BenchView = { id: number; size: string };

/** The Lab's bench: views of LUN, configured from presets, compared side by side. */
export function Bench<View extends BenchView>({
  name,
  first,
  comparisons = [],
  summary,
  settings,
  draw,
  ground,
  note,
  dimensioned = true,
  tools,
}: {
  name: string;
  first: View[];
  /** Ready-made sets of views, each for one question to decide by eye. */
  comparisons?: { label: string; views: View[] }[];
  summary: (view: View) => string;
  settings: (view: View, onChange: (next: View) => void) => ReactNode;
  draw: (view: View) => ReactNode;
  ground?: (view: View) => string | undefined;
  note: string;
  /** Whether the dimensions show on arrival: off where the first question is the look. */
  dimensioned?: boolean;
  /** The bench's own switches in the bar, beside "Dimensions". */
  tools?: ReactNode;
}) {
  const [views, setViews] = useState<View[]>(first);
  const [selected, setSelected] = useState(first[0]!.id);
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState<{ view: View; at: number } | null>(null);
  const [layers, setLayers] = useState<Layer[]>(['margin', 'size', 'gap']);
  const [dimensions, setDimensions] = useState(dimensioned);
  const [zoom, setZoom] = useState('fit');
  const [grid, setGrid] = useState(false);
  // Past every id of the first views and the comparisons.
  const nextId = useRef(1000);
  const current = views.find((view) => view.id === selected) ?? views[0]!;
  const number = views.indexOf(current) + 1;

  // A new view is a copy of the selected one: change one thing and compare.
  const add = () => {
    const view = { ...current, id: nextId.current++ };
    setViews([...views, view]);
    setSelected(view.id);
    setRemoved(null);
    setOpen(true);
  };
  const remove = (view: View) => {
    const at = views.indexOf(view);
    const rest = views.filter((other) => other !== view);
    setViews(rest);
    setRemoved({ view, at });
    if (view.id === current.id) setSelected(rest[Math.min(at, rest.length - 1)]!.id);
  };
  const restore = () => {
    if (!removed) return;
    setViews([...views.slice(0, removed.at), removed.view, ...views.slice(removed.at)]);
    setSelected(removed.view.id);
    setRemoved(null);
  };
  const configure = (view: View) => {
    setSelected(view.id);
    setOpen(true);
  };

  // "Fit": one zoom for all views, the largest at which every picture still fits its place, so that they can be compared.
  const columns = Math.min(views.length, 3);
  const stage = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ width: 0, height: 0 });
  const [natural, setNatural] = useState<Record<number, [number, number]>>({});
  useLayoutEffect(() => {
    const body = stage.current?.querySelector<HTMLElement>('.lab-view-body');
    if (!body) return;
    const watch = new ResizeObserver(() =>
      setPlace({ width: body.clientWidth, height: body.clientHeight }),
    );
    watch.observe(body);
    return () => watch.disconnect();
  }, [views[0]!.id, columns]);
  const fits = views.map((view) => {
    const [width, height] = natural[view.id] ?? [0, 0];
    return width ? Math.min((place.width - ROOM_X) / width, (place.height - ROOM_Y) / height) : 4;
  });
  const factor =
    zoom === 'fit' ? Math.max(1, Math.min(4, Math.floor(Math.min(...fits) * 4) / 4)) : Number(zoom);
  const report = useRef(new Map<number, (width: number, height: number) => void>());
  const sizeOf = useCallback((id: number) => {
    let handler = report.current.get(id);
    if (!handler) {
      handler = (width, height) => setNatural((now) => ({ ...now, [id]: [width, height] }));
      report.current.set(id, handler);
    }
    return handler;
  }, []);

  const toggle = useRef<HTMLDivElement>(null);
  return (
    <div className="lab-bench">
      <div
        className="lab-control"
        role="region"
        aria-label="Lab control"
        data-density="xs"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open || event.defaultPrevented) return;
          setOpen(false);
          toggle.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
        }}
      >
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> {name} configurator
          </strong>
          <div className="lab-control-views" role="group" aria-label="Views">
            {views.map((view, index) => (
              <Button
                key={view.id}
                variant="text"
                aria-label={`View ${index + 1}: ${summary(view)}`}
                aria-pressed={view.id === current.id}
                onPress={() => setSelected(view.id)}
              >
                View {index + 1}
              </Button>
            ))}
            <IconButton
              icon="plus"
              label="Add a view (a copy of the selected one)"
              variant="text"
              onPress={add}
            />
          </div>
          {comparisons.length > 0 && (
            <div className="lab-control-views" role="group" aria-label="Compare">
              <span>Compare</span>
              {comparisons.map((set) => (
                <Button
                  key={set.label}
                  variant="text"
                  onPress={() => {
                    setViews(set.views);
                    setSelected(set.views[0]!.id);
                    setRemoved(null);
                  }}
                >
                  {set.label}
                </Button>
              ))}
            </div>
          )}
          {removed && (
            <Button variant="text" onPress={restore}>
              Undo remove
            </Button>
          )}
          <div className="lab-control-toggle" ref={toggle}>
            {tools}
            <Button
              variant="text"
              aria-pressed={dimensions}
              onPress={() => setDimensions(!dimensions)}
            >
              Dimensions
            </Button>
            <Button variant="text" aria-expanded={open} onPress={() => setOpen(!open)}>
              <Icon name="adjustments-horizontal" />
              <span>{open ? 'Close' : 'Configure'}</span>
              <Icon name={open ? 'chevron-up' : 'chevron-down'} />
            </Button>
          </div>
        </div>
        {open && (
          <div className="lab-control-drawer">
            <div className="lab-control-row" role="group" aria-label={`View ${number}`}>
              <h2>View {number}</h2>
              {settings(current, (next) =>
                setViews(views.map((view) => (view.id === next.id ? next : view))),
              )}
            </div>
            <div className="lab-control-row" role="group" aria-label="Drawing, all views">
              <h2>All views</h2>
              <div className="lab-control-group">
                <LayerChoice chosen={layers} onChange={setLayers} />
                <Choice label="Zoom" options={ZOOMS} value={zoom} onChange={setZoom} />
                <Switch isSelected={grid} onChange={setGrid}>
                  4 px grid lines
                </Switch>
              </div>
            </div>
            <p>{note}</p>
          </div>
        )}
      </div>
      <div
        className="lab-views"
        ref={stage}
        data-rows={views.length > 3 || undefined}
        style={{ '--lab-columns': columns } as React.CSSProperties}
      >
        <h1 className="ui-visually-hidden">{name}</h1>
        {views.map((view, index) => (
          <section
            key={view.id}
            className="lab-view"
            aria-label={`View ${index + 1}`}
            data-selected={(views.length > 1 && view.id === current.id) || undefined}
            onPointerDown={() => setSelected(view.id)}
          >
            <header data-density="xs">
              <h2>
                {views.length > 1 && <strong>View {index + 1}</strong>}
                <span>{summary(view)}</span>
              </h2>
              <IconButton
                icon="adjustments-horizontal"
                label={`Configure view ${index + 1}`}
                variant="text"
                onPress={() => configure(view)}
              />
              {views.length > 1 && (
                <IconButton
                  icon="x"
                  label={`Remove view ${index + 1}`}
                  variant="text"
                  onPress={() => remove(view)}
                />
              )}
            </header>
            <div
              className="lab-button-study lab-view-body"
              data-density={view.size}
              data-grid-lines={grid || undefined}
              style={
                {
                  '--lab-bench-zoom': factor,
                  backgroundImage: ground?.(view),
                } as React.CSSProperties
              }
            >
              <Sheet zoom={factor} layers={dimensions ? layers : []} onSize={sizeOf(view.id)}>
                {draw(view)}
              </Sheet>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
