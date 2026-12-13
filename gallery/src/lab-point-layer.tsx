import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '@lun-ds/ui';

/*
 * Referring by pointing: the layer of the Point prototype, a proposal of the Lab and not a part of the package (docs/OPEN.md).
 * While the key is held (or the mode is latched) one layer over the surface takes every pointer event, so nothing of the surface
 * moves or selects: a press on a thing marks it, a press beside the things marks a place, a drag marks what it covers. The layer
 * also draws what is meant (in front), what is being worked on, and what is proposed (fresh), each over the thing's own box.
 */

export type Mark = {
  n: number;
  /** A thing ("that") or a place ("there"). */
  kind: 'thing' | 'place';
  /** The ids of the things; for a place, its key. */
  targets: readonly string[];
  /** A stretch of text chosen inside the thing. */
  quote?: string;
};
export type MarkDraft = Omit<Mark, 'n'>;

/** What a surface knows about its places. */
export type Surface = {
  /** The place nearest to a point of the viewport, as a key the surface understands. */
  placeAt: (x: number, y: number, box: HTMLElement) => string | null;
  /** Where a place stands now, in the viewport. */
  locate: (key: string, box: HTMLElement) => { x: number; y: number } | null;
};

const THING = '[data-point], [data-clip]';
const idOf = (element: Element) => {
  const { point, clip } = (element as HTMLElement).dataset;
  return (point ?? clip)!;
};
/** The thing under a point of the viewport: the layer itself lies over it, so every element there is asked. */
export function thingAt(x: number, y: number, box: HTMLElement) {
  for (const element of document.elementsFromPoint(x, y)) {
    const thing = element.closest(THING);
    if (thing && box.contains(thing)) return idOf(thing);
  }
  return null;
}

const ARM = 150;
const DOUBLE = 400;

/**
 * The held mode. Alt (Option) down arms it; it shows after 150 ms or with the first press of the pointer, so a typed character
 * (Option+L is @ on a German Mac) never flashes it: any other key lets go. Two short taps latch it, one more lets go. Leaving the
 * window lets go. `onRelease` is called when the key is let go after pointing.
 */
export function usePointing(onRelease: () => void) {
  const [mode, setMode] = useState<'off' | 'armed' | 'on'>('off');
  const [latched, setLatched] = useState(false);
  const now = useRef({ mode, latched, tap: 0, timer: 0, onRelease });
  now.current.latched = latched;
  now.current.onRelease = onRelease;
  const set = (next: 'off' | 'armed' | 'on') => {
    clearTimeout(now.current.timer);
    now.current.mode = next;
    setMode(next);
  };
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const state = now.current;
      if (event.key !== 'Alt') {
        if (state.mode !== 'off') set('off');
        state.tap = 0;
        return;
      }
      if (event.repeat) return;
      // On Windows a bare Alt would open the browser's menu.
      event.preventDefault();
      set('armed');
      state.timer = window.setTimeout(() => set('on'), ARM);
    };
    const up = (event: KeyboardEvent) => {
      const state = now.current;
      if (event.key !== 'Alt' || state.mode === 'off') return;
      event.preventDefault();
      const tapped = state.mode === 'armed';
      set('off');
      const time = performance.now();
      if (tapped && !state.latched && time - state.tap < DOUBLE) {
        state.tap = 0;
        setLatched(true);
      } else if (tapped && !state.latched) {
        state.tap = time;
      } else {
        state.tap = 0;
        setLatched(false);
        state.onRelease();
      }
    };
    const leave = () => {
      if (now.current.mode !== 'off') set('off');
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', leave);
    document.addEventListener('visibilitychange', leave);
    return () => {
      clearTimeout(now.current.timer);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', leave);
      document.removeEventListener('visibilitychange', leave);
    };
  }, []);
  return {
    /** The layer takes the pointer. */
    active: mode !== 'off' || latched,
    /** The mode shows. */
    shown: mode === 'on' || latched,
    latched,
    setLatched,
    /** The first press of the pointer shows an armed mode at once. */
    engage: () => {
      if (now.current.mode === 'armed') set('on');
    },
    /** A control held in place of the key (the bar's cell under a finger). */
    hold: (held: boolean) => {
      if (held) set('on');
      else if (now.current.mode === 'on') {
        set('off');
        now.current.onRelease();
      }
    },
  };
}

type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
};
// The browser's speech recognition is not in TypeScript's DOM types.
const recognition = () => {
  const scope = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};
export const canDictate = () => Boolean(recognition());

/** Dictation while `listening`: every result gives the whole text heard so far. Returns the browser's error, if any. */
export function useDictation(listening: boolean, onText: (text: string) => void) {
  const [error, setError] = useState<string | null>(null);
  const heard = useRef(onText);
  heard.current = onText;
  useEffect(() => {
    const Make = recognition();
    if (!listening || !Make) return;
    const one = new Make();
    one.continuous = true;
    one.interimResults = true;
    one.lang = navigator.language;
    one.onresult = (event) =>
      heard.current(
        Array.from(event.results, (result) => result[0].transcript)
          .join('')
          .trim(),
      );
    one.onerror = (event) => setError(event.error);
    one.start();
    return () => {
      one.onresult = null;
      one.stop();
    };
  }, [listening]);
  return error;
}

type Box = { top: number; left: number; width: number; height: number };
type Point = readonly [number, number];
const MOVED = 4;
const PULL = 24;

/** The room between two boxes, along the axis that parts them; 0 or less when they touch or overlap. */
const apart = (a: Box, b: Box) =>
  Math.max(
    b.left - (a.left + a.width),
    a.left - (b.left + b.width),
    b.top - (a.top + a.height),
    a.top - (b.top + b.height),
  );

/** A stable number from a thing's id, so its contour keeps its shape from one render to the next. */
const seedOf = (id: string) =>
  [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 7);

/**
 * A soft contour round a box of `width` × `height`, `air` outside it: rounded, its edge waving a little by a phase of its own.
 * At `calm` 1 it is the box itself with a small corner: what was proposed has set.
 */
export function contour(width: number, height: number, air: number, seed: number, calm: number) {
  const [w, h] = [width + air * 2, height + air * 2];
  // No rounder than keeps the box's own corner inside the line: r (1 - 1/√2) ≤ air.
  const r = Math.min(h / 2, w / 2, 24, air * 3.4) * (1 - calm) + Math.min(3, h / 2) * calm;
  const straight = [w - 2 * r, h - 2 * r];
  const arc = (Math.PI * r) / 2;
  const length = 2 * (straight[0] + straight[1]) + 4 * arc;
  // Clockwise from the top left: each edge (its start, its direction, its length), then the corner after it (centre, first angle).
  const sides = [
    [r, 0, 1, 0, straight[0], w - r, r, -Math.PI / 2],
    [w, r, 0, 1, straight[1], w - r, h - r, 0],
    [w - r, h, -1, 0, straight[0], r, h - r, Math.PI / 2],
    [0, h - r, 0, -1, straight[1], r, r, Math.PI],
  ] as const;
  // Where a walk along the rounded box stands after `s`, and which way is out.
  const at = (s: number): [number, number, number, number] => {
    for (const [x, y, dx, dy, run, cx, cy, start] of sides) {
      if (s <= run) return [x + dx * s, y + dy * s, dy, -dx];
      s -= run;
      if (s <= arc) {
        const angle = start + (s / arc) * (Math.PI / 2);
        return [
          cx + r * Math.cos(angle),
          cy + r * Math.sin(angle),
          Math.cos(angle),
          Math.sin(angle),
        ];
      }
      s -= arc;
    }
    return [r, 0, 0, -1];
  };
  // Two slow waves that close on themselves, outwards only, so the line never comes nearer the box than its air; their size falls to nothing as the contour sets.
  const waves = Math.max(2, Math.round(length / 140));
  const ripples = Math.max(5, Math.round(length / 53));
  const size = Math.min(3, air * 0.6) * (1 - calm);
  const count = Math.max(24, Math.round(length / 6));
  const points = Array.from({ length: count }, (_, index) => {
    const s = (index / count) * length;
    const [x, y, nx, ny] = at(s);
    const turn = (2 * Math.PI * s) / length;
    const out =
      size *
      (1 + 0.7 * Math.sin(waves * turn + seed) + 0.3 * Math.sin(ripples * turn + seed * 1.7));
    return [x + nx * out, y + ny * out] as const;
  });
  // Through every point, smoothly (Catmull-Rom as cubic Béziers).
  const p = (index: number) => points[(index + count) % count];
  const f = (value: number) => value.toFixed(1);
  let d = `M${f(p(0)[0])} ${f(p(0)[1])}`;
  for (let index = 0; index < count; index++) {
    const [a, b, c, e] = [p(index - 1), p(index), p(index + 1), p(index + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${d}Z`;
}

/** How long a proposal takes to set when it is kept: the panel's time, twice, or nothing under reduced motion. */
function settleTime(element: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  // The token is written in seconds or in milliseconds.
  const value = getComputedStyle(element).getPropertyValue('--dur-panel').trim();
  return (parseFloat(value) * (value.endsWith('ms') ? 1 : 1000) || 300) * 2;
}

/** The fluid form of a proposal: a soft contour round the thing; once kept it settles into the thing's straight box. */
function Contour({
  id,
  rect,
  air,
  settling,
  pull,
  onSettled,
}: {
  id: string;
  rect: Box;
  air: number;
  settling: boolean;
  pull: number;
  onSettled: (id: string) => void;
}) {
  /** How far the setting has come, 0 to 1. */
  const [t, setT] = useState(0);
  const own = useRef<SVGSVGElement>(null);
  const done = useRef(onSettled);
  done.current = onSettled;
  useEffect(() => {
    if (!settling) return;
    const time = settleTime(own.current!);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const next = time ? Math.min(1, (now - start) / time) : 1;
      setT(next);
      if (next < 1) frame = requestAnimationFrame(step);
      else done.current(id);
    });
    return () => cancelAnimationFrame(frame);
  }, [settling, id]);
  // It straightens first, fast at first and slow at the end as LUN's standard curve, and fades in the last part.
  const calm = 1 - (1 - t) ** 3;
  const [w, h] = [rect.width + air * 2, rect.height + air * 2];
  return (
    <svg
      ref={own}
      className="lab-point-contour"
      data-settling={settling || undefined}
      aria-hidden="true"
      width={w}
      height={h}
      style={{
        top: rect.top - air,
        left: rect.left - air,
        transform: pull ? `translateY(${pull}px)` : undefined,
        opacity: t > 0.6 ? (1 - t) / 0.4 : undefined,
      }}
    >
      <path d={contour(rect.width, rect.height, air, seedOf(id), calm)} />
    </svg>
  );
}

/** The working line of the fluid form: a wave at the thing's foot, a piece running along it while the step runs (LUN-9.5). */
function Wave({ rect, air }: { rect: Box; air: number }) {
  const [w, h] = [rect.width + air * 2, air * 2];
  const crests = Math.max(2, Math.round(w / 48));
  const d = Array.from({ length: crests * 8 + 1 }, (_, index) => {
    const x = (index / (crests * 8)) * w;
    const y = h / 2 + Math.sin((index / 8) * 2 * Math.PI) * (h / 4);
    return `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
  return (
    <svg
      className="lab-point-wave"
      aria-hidden="true"
      width={w}
      height={h}
      style={{ top: rect.top + rect.height, left: rect.left - air }}
    >
      <path d={d} pathLength={100} />
      <path d={d} pathLength={100} />
    </svg>
  );
}

/** Whether a point lies in a polygon (ray casting). */
function inside([x, y]: Point, polygon: readonly Point[]) {
  let hit = false;
  for (let index = 0, last = polygon.length - 1; index < polygon.length; last = index++) {
    const [ax, ay] = polygon[index];
    const [bx, by] = polygon[last];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

export function PointLayer({
  active,
  shown,
  surface,
  marks,
  places,
  shape,
  feedback,
  fresh,
  settled,
  working,
  presence,
  form,
  labelOf,
  onEngage,
  onMark,
  onUnmark,
  onKeep,
  onDrop,
  onSettled,
}: {
  active: boolean;
  shown: boolean;
  surface: Surface;
  marks: readonly Mark[];
  /** How a place is marked: a press beside the things, or the right button anywhere. */
  places: 'ground' | 'right';
  shape: 'box' | 'free';
  feedback: 'forward' | 'inverted';
  /** The things that carry a proposal. */
  fresh: readonly string[];
  /** The things whose proposal was just kept: in the fluid form they set before the eye. */
  settled: readonly string[];
  /** The thing being worked on. */
  working: string | null;
  presence: 'thing' | 'pointer';
  /** How the assistant's work looks: straight as the rest, or fluid until it is kept. */
  form: 'straight' | 'fluid';
  labelOf: (mark: MarkDraft | string) => string;
  onEngage: () => void;
  onMark: (mark: MarkDraft) => void;
  onUnmark: (n: number) => void;
  onKeep: (thing: string) => void;
  onDrop: (thing: string) => void;
  onSettled: (thing: string) => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);
  const [things, setThings] = useState<Record<string, Box>>({});
  /** The air round a thing in front, as the density sets it. */
  const [air, setAir] = useState(4);
  const [spots, setSpots] = useState<Record<string, { x: number; y: number }>>({});
  const [hover, setHover] = useState<string | null>(null);
  const [lasso, setLasso] = useState<readonly Point[] | null>(null);
  /** What the drag covers so far: it comes forward before the hand lets go. */
  const [cover, setCover] = useState<readonly string[]>([]);
  const [pull, setPull] = useState<{ thing: string; by: number } | null>(null);
  const drag = useRef<{ start: Point; path: Point[]; moved: boolean; button: number } | null>(null);
  const pulling = useRef<{ thing: string; from: number } | null>(null);
  /** The click that follows a pull is not a second keep. */
  const pulled = useRef(false);

  // Measured once per frame when the box changes size, content or scroll position, as the review layer does.
  useLayoutEffect(() => {
    const box = layer.current?.parentElement;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setTick((value) => value + 1));
    };
    const resize = new ResizeObserver(measure);
    resize.observe(box);
    const content = new MutationObserver(measure);
    content.observe(box, { childList: true, subtree: true, characterData: true });
    box.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      content.disconnect();
      box.removeEventListener('scroll', measure, true);
    };
  }, []);
  const placeKeys = marks.flatMap((mark) => (mark.kind === 'place' ? mark.targets : [])).join('|');
  useLayoutEffect(() => {
    const box = layer.current?.parentElement;
    if (!box) return;
    const frame = box.getBoundingClientRect();
    const next: Record<string, Box> = {};
    box.querySelectorAll(THING).forEach((element) => {
      const rect = element.getBoundingClientRect();
      next[idOf(element)] = {
        top: rect.top - frame.top,
        left: rect.left - frame.left,
        width: rect.width,
        height: rect.height,
      };
    });
    setAir(parseFloat(getComputedStyle(box).getPropertyValue('--control-between')) || 4);
    const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);
    setThings((before) => (same(before, next) ? before : next));
    const stand: Record<string, { x: number; y: number }> = {};
    for (const key of placeKeys ? placeKeys.split('|') : []) {
      const spot = surface.locate(key, box);
      if (spot) stand[key] = { x: spot.x - frame.left, y: spot.y - frame.top };
    }
    setSpots((before) => (same(before, stand) ? before : stand));
    // `surface` answers from the box alone, so the measure follows the box and the places.
  }, [tick, placeKeys]);
  useEffect(() => {
    if (!shown) setHover(null);
  }, [shown]);

  const box = () => layer.current!.parentElement!;
  const covered = (points: readonly Point[]) => {
    const [[ax, ay], [bx, by]] = [points[0], points[points.length - 1]];
    const hit: string[] = [];
    box()
      .querySelectorAll(THING)
      .forEach((element) => {
        const rect = element.getBoundingClientRect();
        const within =
          shape === 'box'
            ? rect.left < Math.max(ax, bx) &&
              rect.right > Math.min(ax, bx) &&
              rect.top < Math.max(ay, by) &&
              rect.bottom > Math.min(ay, by)
            : inside([rect.left + rect.width / 2, rect.top + rect.height / 2], points);
        if (within && !hit.includes(idOf(element))) hit.push(idOf(element));
      });
    return hit;
  };

  const marked = new Map<string, number>();
  for (const mark of marks)
    if (mark.kind === 'thing') for (const target of mark.targets) marked.set(target, mark.n);
  const fluid = form === 'fluid';
  // In the fluid form a proposal and the work on it are drawn by their own contour and wave; what the person means stays straight.
  const front = new Set([...marked.keys(), ...(fluid ? [] : fresh), ...cover]);
  if (hover && shown) front.add(hover);
  if (working && !fluid) front.add(working);
  const frame = layer.current?.parentElement?.getBoundingClientRect();
  const local = (points: readonly Point[]) =>
    points.map(([x, y]) => [x - (frame?.left ?? 0), y - (frame?.top ?? 0)] as const);
  const at = working ? things[working] : undefined;
  const drawn = fluid ? [...new Set([...fresh, ...settled])].filter((id) => things[id]) : [];
  // Two contours never touch: each takes at most half the room between two drawn things, less its line and a pixel; its wave reaches 1.2 of its air further.
  const room = Math.min(
    ...drawn.flatMap((a, index) => drawn.slice(index + 1).map((b) => apart(things[a], things[b]))),
  );
  const outline = Math.max(1, Math.min(air, (room / 2 - 2) / 2.2));

  return (
    <div
      ref={layer}
      className="lab-point-layer"
      data-feedback={feedback}
      data-form={form}
      data-shown={shown || undefined}
    >
      {drawn.map((id) => (
        <Contour
          key={id}
          id={id}
          rect={things[id]}
          air={outline}
          settling={!fresh.includes(id)}
          pull={pull?.thing === id ? pull.by : 0}
          onSettled={onSettled}
        />
      ))}
      {fluid && working && presence === 'thing' && things[working] && (
        <Wave rect={things[working]} air={air} />
      )}
      {[...front].map((id) => {
        const rect = things[id];
        if (!rect) return null;
        return (
          <i
            key={id}
            className="lab-point-front"
            data-marked={marked.has(id) || undefined}
            data-fresh={(!fluid && fresh.includes(id)) || undefined}
            data-working={(id === working && presence === 'thing') || undefined}
            style={{
              ...rect,
              transform: pull?.thing === id ? `translateY(${pull.by}px)` : undefined,
            }}
          />
        );
      })}
      {active && (
        <div
          className="lab-point-catch"
          onContextMenu={(event) => event.preventDefault()}
          onPointerLeave={() => setHover(null)}
          onPointerDown={(event) => {
            if (event.button !== 0 && event.button !== 2) return;
            // Focus and the text selection stay where they are.
            event.preventDefault();
            onEngage();
            event.currentTarget.setPointerCapture(event.pointerId);
            const start: Point = [event.clientX, event.clientY];
            drag.current = { start, path: [start], moved: false, button: event.button };
          }}
          onPointerMove={(event) => {
            const now = drag.current;
            if (!now) {
              if (shown) setHover(thingAt(event.clientX, event.clientY, box()));
              return;
            }
            const point: Point = [event.clientX, event.clientY];
            if (Math.hypot(point[0] - now.start[0], point[1] - now.start[1]) > MOVED)
              now.moved = true;
            if (!now.moved) return;
            now.path.push(point);
            const points = shape === 'box' ? [now.start, point] : [...now.path];
            setLasso(points);
            setCover(covered(points));
          }}
          onPointerUp={(event) => {
            const now = drag.current;
            drag.current = null;
            setLasso(null);
            setCover([]);
            if (!now) return;
            const [x, y] = [event.clientX, event.clientY];
            if (now.moved) {
              const targets = covered(shape === 'box' ? [now.start, [x, y]] : now.path);
              if (targets.length) onMark({ kind: 'thing', targets });
              return;
            }
            const thing = now.button === 0 ? thingAt(x, y, box()) : null;
            if (thing) onMark({ kind: 'thing', targets: [thing] });
            else if (places === (now.button === 2 ? 'right' : 'ground')) {
              const key = surface.placeAt(x, y, box());
              if (key) onMark({ kind: 'place', targets: [key] });
            }
          }}
          onPointerCancel={() => {
            drag.current = null;
            setLasso(null);
            setCover([]);
          }}
        />
      )}
      {lasso && (
        <svg className="lab-point-lasso" aria-hidden="true">
          {shape === 'box' ? (
            <rect
              x={Math.min(local(lasso)[0][0], local(lasso)[1][0])}
              y={Math.min(local(lasso)[0][1], local(lasso)[1][1])}
              width={Math.abs(lasso[1][0] - lasso[0][0])}
              height={Math.abs(lasso[1][1] - lasso[0][1])}
            />
          ) : (
            <polygon
              points={local(lasso)
                .map((point) => point.join(','))
                .join(' ')}
            />
          )}
        </svg>
      )}
      {marks.flatMap((mark) =>
        mark.targets.map((target, index) => {
          const rect = things[target];
          const spot = mark.kind === 'place' ? spots[target] : undefined;
          if (!rect && !spot) return null;
          const style = spot
            ? { top: spot.y, left: spot.x }
            : // A thing can reach beyond the view of its surface (a long clip): its mark stays in the layer.
              { top: rect!.top, left: `min(${rect!.left + rect!.width}px, 100%)` };
          // One mark is one button; on the further things of a group its number is repeated for the eye.
          return index === 0 ? (
            <button
              key={`${mark.n}-${target}`}
              type="button"
              className="lab-point-mark"
              data-place={mark.kind === 'place' || undefined}
              style={style}
              aria-label={`Remove mark ${mark.n}: ${labelOf(mark)}`}
              onClick={() => onUnmark(mark.n)}
            >
              {mark.n}
            </button>
          ) : (
            <span
              key={`${mark.n}-${target}`}
              className="lab-point-mark"
              style={style}
              aria-hidden="true"
            >
              {mark.n}
            </span>
          );
        }),
      )}
      {fresh.map((id) => {
        const rect = things[id];
        if (!rect) return null;
        return (
          // Pulled towards oneself the proposal is kept; let go earlier it falls back. Enter keeps, Delete drops.
          <button
            key={id}
            type="button"
            className="lab-point-grip"
            style={{
              top: rect.top + rect.height,
              left: rect.left + rect.width / 2,
              transform: pull?.thing === id ? `translateY(${pull.by}px)` : undefined,
            }}
            aria-label={`Keep the change in ${labelOf(id)}`}
            aria-keyshortcuts="Enter Delete"
            onClick={() => {
              if (!pulled.current) onKeep(id);
              pulled.current = false;
            }}
            onKeyDown={(event) => {
              if (event.key === 'Delete' || event.key === 'Backspace') onDrop(id);
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              pulling.current = { thing: id, from: event.clientY };
            }}
            onPointerMove={(event) => {
              const now = pulling.current;
              if (now)
                setPull({
                  thing: id,
                  by: Math.max(0, Math.min(PULL, event.clientY - now.from)),
                });
            }}
            onPointerUp={(event) => {
              const now = pulling.current;
              pulling.current = null;
              setPull(null);
              const by = now ? event.clientY - now.from : 0;
              pulled.current = by > MOVED;
              // A pull that went the whole way keeps; a shorter one falls back.
              if (by >= PULL) onKeep(id);
            }}
          />
        );
      })}
      {presence === 'pointer' && at && (
        <span
          className="lab-point-pointer"
          aria-hidden="true"
          style={{ translate: `${at.left + at.width}px ${at.top + at.height / 2}px` }}
        >
          <Icon name="pointer" />
          Assistant
        </span>
      )}
    </div>
  );
}
