import { useEffect, useRef, useState, type Ref } from 'react';
import {
  Button,
  Player,
  Timeline,
  WorkspaceSplit,
  useAnchorSearch,
  useInspectorPane,
} from '@lun-ds/ui';
import { AskBar, type AskGroup } from './lab-ask-bar';
import { Choice, type Options } from './lab-bench';
import {
  PointLayer,
  canDictate,
  thingAt,
  useDictation,
  usePointing,
  type Mark,
  type MarkDraft,
  type Surface,
} from './lab-point-layer';
import { LabShell } from './lab-shell';
import {
  APART,
  DURATION,
  FPS,
  RATES,
  SHORTEST,
  SNAP,
  TRACKS,
  clamp,
  snap,
  timecode,
  type Track,
} from './video-sample';
import './video.css';

/*
 * Point: telling an assistant what is meant by pointing at it. A proposal of the Lab, not a rule and not a part of the package
 * (docs/OPEN.md); the answers are stand-ins and say so. The choices of the Lab's control are the open questions.
 *
 * - Hold Option: a press marks a thing ("that"), a press beside the things marks a place ("there"), a drag marks what it covers.
 *   A stretch of text chosen before becomes a mark too. Two short taps, or the bar's cell, latch the mode.
 * - Let go: the bar's field has focus. Enter sends; the bar then shows only the sentence that is running.
 * - What comes back is a proposal on the thing: pull its grip or keep it in the Peek (LUN-12.6); drop it there.
 * - A longer run goes thing by thing. A press on the thing in work takes it back, a new sentence waits for the next step,
 *   Escape stops.
 * - The fluid form draws what the assistant proposes by a soft contour; kept, it sets into the straight ground.
 * - The history is the conversation and the changes in one list, as a version history keeps them: a kept change can be undone
 *   by itself while nothing later touched its thing, and every change can be gone back to. What is marked filters it.
 * - On touch an edge of the work can be held in place of the key, by the other hand.
 */

type Para = { id: string; text: string };
const PARAS: readonly Para[] = [
  {
    id: 'p1',
    text: 'The eastern quay was rebuilt in 2024. The work took fourteen months and closed two berths for most of that time. Traffic moved to the western quay.',
  },
  {
    id: 'p2',
    text: 'Since the reopening the cranes run on shore power. Noise at night fell below the limit for the first time, which the neighbours had asked for since 2019.',
  },
  {
    id: 'p3',
    text: 'Three shipping lines returned in the first quarter. A fourth is in talks. None of them asked for longer berths.',
  },
  {
    id: 'p4',
    text: 'The pilots report shorter waiting times at the entrance. They also report more small craft in the fairway on weekends.',
  },
  {
    id: 'p5',
    text: 'The next step is the rail link. Its plan is due in spring, and the funding is open.',
  },
];
const START: readonly Track[] = TRACKS.filter(({ id }) => id === 'v' || id === 'en');
/** Pixels per second at 100 %, as the Timeline draws them. */
const PER = 40;

type Medium = 'text' | 'video';
type Thing = { id: string; label: string; text: string };
type Clip = Track['clips'][number];
/** A step of the assistant, and so a proposal once it is done; `remove` and `set` only undo a step that was kept. */
type Op = { thing: string } & (
  | { kind: 'edit'; text: string }
  | { kind: 'trim'; end: number }
  | { kind: 'insert'; place: string; text: string }
  | { kind: 'move'; place: string }
  | { kind: 'remove' }
  | { kind: 'set'; clip: Clip }
);
type Work = readonly Para[] | readonly Track[];
/** A line of the history: something said, or a change of the work with what it was before and after. */
type Entry = {
  n: number;
  medium: Medium;
  who: 'You' | 'Assistant';
  text: string;
  /** The things it concerns; `all` for a step back, which can touch every one. */
  things: readonly string[] | 'all';
  change?: { before: Work; after: Work; op?: Op };
};

function applyText(paras: readonly Para[], op: Op): readonly Para[] {
  if (op.kind === 'edit')
    return paras.map((one) => (one.id === op.thing ? { ...one, text: op.text } : one));
  if (op.kind === 'trim' || op.kind === 'set') return paras;
  if (op.kind === 'remove') return paras.filter(({ id }) => id !== op.thing);
  // A place is the end of a paragraph (`gap:p2`), or the start of the text (`gap:`).
  const after = op.place.slice(4);
  const one =
    op.kind === 'insert'
      ? { id: op.thing, text: op.text }
      : paras.find(({ id }) => id === op.thing);
  if (!one || after === op.thing) return paras;
  const rest = paras.filter(({ id }) => id !== op.thing);
  const at = after ? rest.findIndex(({ id }) => id === after) + 1 : 0;
  return [...rest.slice(0, at), one, ...rest.slice(at)];
}

function applyVideo(tracks: readonly Track[], op: Op): readonly Track[] {
  // A place is a time on a track (`t:en:13.4`).
  const [, trackId, time] = 'place' in op ? op.place.split(':') : [];
  const byStart = (a: { start: number }, b: { start: number }) => a.start - b.start;
  return tracks.map((track) => {
    if (op.kind === 'remove')
      return { ...track, clips: track.clips.filter(({ id }) => id !== op.thing) };
    if (op.kind === 'insert')
      return track.id === trackId
        ? {
            ...track,
            clips: [
              ...track.clips,
              { id: op.thing, start: Number(time), end: Number(time) + 2, text: op.text },
            ].sort(byStart),
          }
        : track;
    const clip = track.clips.find(({ id }) => id === op.thing);
    if (!clip) return track;
    const next =
      op.kind === 'set'
        ? op.clip
        : op.kind === 'edit'
          ? { ...clip, text: op.text }
          : op.kind === 'trim'
            ? { ...clip, end: op.end }
            : { ...clip, start: Number(time), end: Number(time) + clip.end - clip.start };
    return {
      ...track,
      clips: track.clips.map((one) => (one === clip ? next : one)).sort(byStart),
    };
  });
}

/** The step that takes a kept step back, from the work as it was before it. */
function inverse(op: Op, before: Work): Op {
  if (op.kind === 'insert') return { thing: op.thing, kind: 'remove' };
  const text = (before as readonly (Para | Track)[]).every((one) => 'text' in one);
  if (text) {
    const paras = before as readonly Para[];
    const index = paras.findIndex(({ id }) => id === op.thing);
    if (op.kind === 'move')
      return {
        thing: op.thing,
        kind: 'move',
        place: index > 0 ? `gap:${paras[index - 1].id}` : 'gap:',
      };
    return { thing: op.thing, kind: 'edit', text: paras[index].text };
  }
  const clip = (before as readonly Track[])
    .flatMap(({ clips }) => clips)
    .find(({ id }) => id === op.thing)!;
  return { thing: op.thing, kind: 'set', clip };
}

const paragraphs = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>('[data-point]')];
const TEXT: Surface = {
  placeAt(_x, y, box) {
    // The boundary nearest to the point: the start of the text, or the end of a paragraph.
    let best: string | null = null;
    let near = Infinity;
    paragraphs(box).forEach((one, index) => {
      const rect = one.getBoundingClientRect();
      if (index === 0 && Math.abs(y - rect.top) < near) {
        near = Math.abs(y - rect.top);
        best = 'gap:';
      }
      if (Math.abs(y - rect.bottom) < near) {
        near = Math.abs(y - rect.bottom);
        best = `gap:${one.dataset.point}`;
      }
    });
    return best;
  },
  locate(key, box) {
    const all = paragraphs(box);
    const index = all.findIndex((one) => one.dataset.point === key.slice(4));
    if (key !== 'gap:' && index < 0) return null;
    const above = all[index]?.getBoundingClientRect();
    const below = all[index + 1]?.getBoundingClientRect();
    if (!above && !below) return null;
    return {
      x: (above ?? below)!.left,
      y: above && below ? (above.bottom + below.top) / 2 : above ? above.bottom : below!.top,
    };
  },
};
const VIDEO: Surface = {
  placeAt(x, y, box) {
    const ruler = box.querySelector('.ui-timeline-ruler-lane')?.getBoundingClientRect();
    if (!ruler) return null;
    const within = (rect: DOMRect) => y >= rect.top && y <= rect.bottom;
    const lane = [...box.querySelectorAll('.ui-timeline-lane')].findIndex((one) =>
      within(one.getBoundingClientRect()),
    );
    if (lane < 0 && !within(ruler)) return null;
    // On the ruler the time belongs to the subtitles.
    const track = START[lane < 0 ? START.length - 1 : lane];
    return `t:${track.id}:${clamp(snap((x - ruler.left) / PER), 0, DURATION - 2).toFixed(1)}`;
  },
  locate(key, box) {
    const [, trackId, time] = key.split(':');
    const ruler = box.querySelector('.ui-timeline-ruler-lane')?.getBoundingClientRect();
    const lanes = box.querySelectorAll('.ui-timeline-lane');
    const lane = lanes[START.findIndex(({ id }) => id === trackId)]?.getBoundingClientRect();
    if (!ruler || !lane) return null;
    return { x: ruler.left + Number(time) * PER, y: lane.top + lane.height / 2 };
  },
};

const cut = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;
/** The stand-in for a shorter text: without its last sentence, or without its last words. */
function shorter(text: string) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [];
  if (sentences.length > 1) return sentences.slice(0, -1).join('').trim();
  const words = text.split(' ');
  if (words.length < 5) return text;
  const kept = words
    .slice(0, Math.ceil(words.length * 0.6))
    .join(' ')
    .replace(/[,;:.]$/, '');
  return /[.!?]$/.test(text) ? `${kept}.` : kept;
}

const STAND_IN = 'Lab stand-in: it can shorten, move to a place, and add at a place.';
/** What the stand-in makes of a sentence and the marks: its steps, or one sentence in answer. */
function plan(
  sentence: string,
  marks: readonly Mark[],
  things: readonly Thing[],
  tracks: readonly Track[] | null,
  newId: () => string,
): { steps: Op[]; answer?: string } {
  const says = (words: RegExp) => words.test(sentence.toLowerCase());
  const meant = marks.filter(({ kind }) => kind === 'thing');
  const ids = [...new Set(meant.flatMap(({ targets }) => targets))];
  const place = marks.find(({ kind }) => kind === 'place')?.targets[0];
  if (says(/move|put|shift|schieb/) && ids.length && place)
    return { steps: ids.map((thing) => ({ thing, kind: 'move', place })) };
  if (says(/add|insert|write|new|here|einf|hier|neu/) && place)
    return {
      steps: [
        {
          thing: newId(),
          kind: 'insert',
          place,
          text: tracks ? 'New line' : 'A new paragraph stands here.',
        },
      ],
    };
  if (!says(/short|tight|trim|cut|kürz|kuerz|straff/)) return { steps: [], answer: STAND_IN };
  const all = says(/\ball\b|every|whole|alle|ganz/);
  const targets = ids.length ? ids : all ? things.map(({ id }) => id) : [];
  if (!targets.length) return { steps: [], answer: 'Point at what you mean, or say “all”.' };
  return {
    steps: targets.map((thing): Op => {
      const picture = tracks
        ?.find(({ kind }) => kind === 'video')
        ?.clips.find((c) => c.id === thing);
      if (picture)
        return {
          thing,
          kind: 'trim',
          end: snap(picture.start + (picture.end - picture.start) * 0.75),
        };
      const text = things.find(({ id }) => id === thing)?.text ?? '';
      const quote = meant.find(({ targets: of }) => of.length === 1 && of[0] === thing)?.quote;
      return {
        thing,
        kind: 'edit',
        text: quote ? text.replace(quote, shorter(quote)) : shorter(text),
      };
    }),
  };
}

const MEDIUM: Options = [
  ['text', 'Text'],
  ['video', 'Video'],
];
const PLACES: Options = [
  ['ground', 'A press beside the things'],
  ['right', 'The right button'],
];
const SHAPE: Options = [
  ['box', 'Box'],
  ['free', 'Freeform'],
];
const FEEDBACK: Options = [
  ['forward', 'Comes forward'],
  ['inverted', 'Inverted'],
];
const PRESENCE: Options = [
  ['thing', 'At the thing'],
  ['pointer', 'A travelling pointer'],
];
const WAIT: Options = [
  ['0', 'At once'],
  ['1000', '1 second'],
  ['5000', '5 seconds'],
  ['20000', '20 seconds'],
];
const SPEECH: Options = [
  ['off', 'Off'],
  ['on', 'On'],
];
const AFTER: Options = [
  ['enter', 'Enter sends'],
  ['release', 'Letting go sends'],
];
const FORM: Options = [
  ['straight', 'Straight'],
  ['fluid', 'Fluid'],
];
const TOUCH: Options = [
  ['cell', 'The bar’s cell'],
  ['edge', 'An edge'],
];

export function PointLab() {
  const search = useAnchorSearch();
  const [medium, setMedium] = useState<Medium>('text');
  const [places, setPlaces] = useState('ground');
  const [shape, setShape] = useState('box');
  const [feedback, setFeedback] = useState('forward');
  const [presence, setPresence] = useState('thing');
  const [wait, setWait] = useState('1000');
  const [speech, setSpeech] = useState('off');
  const [after, setAfter] = useState('enter');
  const [form, setForm] = useState('fluid');
  const [touch, setTouch] = useState('cell');

  const [paras, setParas] = useState(PARAS);
  const [tracks, setTracks] = useState(START);
  const [time, setTime] = useState(13.4);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [active, setActive] = useState('en');
  const [selected, setSelected] = useState<string | null>(null);

  const [marks, setMarks] = useState<readonly Mark[]>([]);
  const [text, setText] = useState('');
  /** The proposals: steps that are done and neither kept nor dropped. */
  const [ops, setOps] = useState<readonly Op[]>([]);
  const [run, setRun] = useState<{ steps: readonly Op[]; index: number } | null>(null);
  /** What the assistant said last, and what it says beside its work. */
  const [note, setNote] = useState('');
  const [said, setSaid] = useState('');
  /** Proposals just kept: in the fluid form they set before they go. */
  const [settled, setSettled] = useState<readonly string[]>([]);
  const [history, setHistory] = useState<readonly Entry[]>([]);
  const logged = useRef(0);
  const log = (entry: Omit<Entry, 'n' | 'medium'>) => {
    logged.current += 1;
    const n = logged.current;
    setHistory((all) => [{ ...entry, n, medium }, ...all]);
  };
  const queued = useRef<Op[]>([]);
  const spoke = useRef(false);
  const made = useRef(0);
  const released = useRef(() => {});
  const pointing = usePointing(() => released.current());

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      setTime((value) => {
        const next = value + ((now - last) / 1000) * rate;
        last = now;
        if (next >= DURATION) setPlaying(false);
        return Math.min(DURATION, next);
      });
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, rate]);

  const shownParas = ops.reduce(applyText, paras);
  const shownTracks = ops.reduce(applyVideo, tracks);
  const things: readonly Thing[] =
    medium === 'text'
      ? shownParas.map((one, index) => ({ ...one, label: `Paragraph ${index + 1}` }))
      : shownTracks.flatMap((track) =>
          track.clips.map((clip, index) => ({
            id: clip.id,
            label: `${track.name} ${index + 1}`,
            text: clip.text,
          })),
        );
  const nameOf = (id: string) => things.find((one) => one.id === id)?.label ?? 'a new part';
  const placeName = (key: string) => {
    if (medium === 'text')
      return key === 'gap:' ? 'before Paragraph 1' : `after ${nameOf(key.slice(4))}`;
    const [, trackId, at] = key.split(':');
    return `${START.find(({ id }) => id === trackId)?.name} at ${timecode(Number(at))}`;
  };
  const labelOf = (mark: MarkDraft | string) =>
    typeof mark === 'string'
      ? nameOf(mark)
      : mark.kind === 'place'
        ? placeName(mark.targets[0])
        : mark.quote
          ? `“${cut(mark.quote, 24)}” in ${nameOf(mark.targets[0])}`
          : mark.targets.length > 1
            ? `${nameOf(mark.targets[0])} and ${mark.targets.length - 1} more`
            : nameOf(mark.targets[0]);

  const describe = (op: Op) =>
    op.kind === 'edit'
      ? `${nameOf(op.thing)} shorter`
      : op.kind === 'trim'
        ? `${nameOf(op.thing)} ends at ${timecode(op.end)}`
        : op.kind === 'insert'
          ? `New ${medium === 'text' ? 'paragraph' : 'line'} ${medium === 'text' ? '' : 'on '}${placeName(op.place)}`
          : `${nameOf(op.thing)} moved ${medium === 'text' ? '' : 'to '}${placeName('place' in op ? op.place : '')}`;

  const mark = (draft: MarkDraft) =>
    setMarks((all) => {
      // A second press on a marked thing or place takes its mark away.
      const same = all.find(
        (one) =>
          one.kind === draft.kind &&
          !one.quote &&
          !draft.quote &&
          one.targets.join() === draft.targets.join(),
      );
      if (same) return all.filter((one) => one !== same);
      return [...all, { ...draft, n: all.reduce((most, one) => Math.max(most, one.n), 0) + 1 }];
    });

  const step = run?.steps[run.index];
  const working = step && step.kind !== 'insert' ? step.thing : null;
  const stop = () => {
    queued.current = [];
    setRun(null);
    setSaid('');
    setNote('Stopped. What was done stays as a proposal.');
    log({ who: 'You', text: 'Stopped the run', things: [] });
  };
  /** The thing in work goes back to the person; the run goes on with the next. */
  const leave = () => {
    if (!run || !working) return;
    log({ who: 'You', text: `Took ${nameOf(working)} back`, things: [working] });
    const rest = [...queued.current, ...run.steps.slice(run.index + 1)];
    queued.current = [];
    if (rest.length) {
      setRun({ steps: rest, index: 0 });
      setSaid(`Left ${nameOf(working)} to you.`);
    } else {
      setRun(null);
      setSaid('');
      setNote(`Left ${nameOf(working)} to you.`);
    }
  };
  useEffect(() => {
    if (!run) return;
    const timer = window.setTimeout(() => {
      const done = run.steps[run.index];
      setOps((all) => [...all.filter((one) => one.thing !== done.thing), done]);
      log({ who: 'Assistant', text: `Proposed: ${describe(done)}`, things: [done.thing] });
      // A sentence sent meanwhile was waiting for this boundary.
      const steps = [
        ...run.steps.slice(0, run.index + 1),
        ...queued.current,
        ...run.steps.slice(run.index + 1),
      ];
      queued.current = [];
      setSaid('');
      if (run.index + 1 < steps.length) setRun({ steps, index: run.index + 1 });
      else {
        setRun(null);
        setNote(
          steps.length === 1
            ? 'Lab stand-in: one change proposed. Keep or drop it.'
            : `Lab stand-in: ${steps.length} changes proposed. Keep or drop them.`,
        );
      }
    }, Number(wait));
    return () => clearTimeout(timer);
  }, [run, wait]);

  const send = () => {
    const sentence = text.trim();
    if (!sentence) return;
    const made_ = plan(sentence, marks, things, medium === 'video' ? shownTracks : null, () => {
      made.current += 1;
      return `new${made.current}`;
    });
    setText('');
    setMarks([]);
    pointing.setLatched(false);
    log({
      who: 'You',
      text: `“${sentence}”${marks.length ? `, with ${marks.map((one) => `${one.n} ${labelOf(one)}`).join(', ')}` : ''}`,
      things: marks.flatMap((one) => (one.kind === 'thing' ? one.targets : [])),
    });
    if (!made_.steps.length) {
      if (run) setSaid(made_.answer ?? '');
      else setNote(made_.answer ?? '');
      log({ who: 'Assistant', text: made_.answer ?? '', things: [] });
    } else if (run) {
      queued.current.push(...made_.steps);
      setSaid(`Waits for the next step: “${cut(sentence, 32)}”.`);
    } else {
      setNote('');
      setRun({ steps: made_.steps, index: 0 });
    }
  };
  released.current = () => {
    search.show();
    if (spoke.current && after === 'release') send();
    spoke.current = false;
  };

  const work: Work = medium === 'text' ? paras : tracks;
  const apply = (on: Work, op: Op): Work =>
    medium === 'text'
      ? applyText(on as readonly Para[], op)
      : applyVideo(on as readonly Track[], op);
  const setWork = (next: Work) =>
    medium === 'text' ? setParas(next as readonly Para[]) : setTracks(next as readonly Track[]);
  /** Keeps proposals one after the other: each is a change of its own in the history, by the assistant and kept by the person. */
  const keepAll = (kept: readonly Op[]) => {
    let now = work;
    for (const op of kept) {
      const next = apply(now, op);
      log({
        who: 'You',
        text: `Kept: ${describe(op)}, by Assistant`,
        things: [op.thing],
        change: { before: now, after: next, op },
      });
      now = next;
    }
    setWork(now);
    setOps((all) => all.filter((one) => !kept.includes(one)));
    if (form === 'fluid')
      setSettled((all) => [...new Set([...all, ...kept.map(({ thing }) => thing)])]);
  };
  const keep = (thing: string) => {
    const op = ops.find((one) => one.thing === thing);
    if (!op) return;
    keepAll([op]);
    setNote(`Kept: ${nameOf(thing)}.`);
  };
  const drop = (thing: string) => {
    const op = ops.find((one) => one.thing === thing);
    if (op) log({ who: 'You', text: `Dropped: ${describe(op)}`, things: [thing] });
    setOps((all) => all.filter((one) => one.thing !== thing));
    setNote('Dropped.');
  };

  // The history of this medium, newest first; with marks set, only what concerns the marked things.
  const focus = marks.flatMap((one) => (one.kind === 'thing' ? one.targets : []));
  const shownHistory = history.filter(
    (entry) =>
      entry.medium === medium &&
      (!focus.length ||
        entry.things === 'all' ||
        entry.things.some((thing) => focus.includes(thing))),
  );
  /** A kept change can be undone by itself while no later change touched its thing (a revert without a conflict). */
  const undoable = (entry: Entry) =>
    Boolean(entry.change?.op) &&
    // A proposal waiting on the thing was made from the work as it is now; it builds on the change as well.
    !ops.some(({ thing }) => (entry.things as readonly string[]).includes(thing)) &&
    !history.some(
      (later) =>
        later.n > entry.n &&
        later.medium === entry.medium &&
        later.change &&
        (later.things === 'all' ||
          later.things.some((thing) => (entry.things as readonly string[]).includes(thing))),
    );
  const undo = (entry: Entry) => {
    const next = apply(work, inverse(entry.change!.op!, entry.change!.before));
    setWork(next);
    log({
      who: 'You',
      text: `Undid: ${entry.text.replace(/^Kept: /, '').replace(/, by Assistant$/, '')}`,
      things: entry.things,
      change: { before: work, after: next },
    });
    setNote('Undone.');
  };
  /** Back to the work as it was after a line: a new line of its own, so nothing of what came between is lost. */
  const back = (after: Work, text: string) => {
    setWork(after);
    log({ who: 'You', text: `Back to: ${text}`, things: 'all', change: { before: work, after } });
    setNote('Gone back. The history keeps what came between.');
  };

  const listening = speech === 'on' && pointing.shown;
  const speechError = useDictation(listening, (heard) => {
    spoke.current = true;
    setText(heard);
  });

  // A stretch of text chosen before the key went down is what is meant.
  useEffect(() => {
    if (!pointing.shown) return;
    const chosen = getSelection();
    // A selection ends in a text node, or in the paragraph itself.
    const thingOf = (node?: Node | null) =>
      (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>('[data-point]');
    const from = thingOf(chosen?.anchorNode);
    const quote = chosen?.toString().trim();
    if (!chosen || !from || !quote || from !== thingOf(chosen.focusNode)) return;
    mark({ kind: 'thing', targets: [from.dataset.point!], quote });
    chosen.removeAllRanges();
  }, [pointing.shown]);

  // Escape outside the bar: first the marks and the latch, then the run.
  const escape = useRef(() => {});
  escape.current = () => {
    if (marks.length || pointing.latched) {
      setMarks([]);
      pointing.setLatched(false);
    } else if (run) stop();
  };
  // Mod+Z outside a field undoes the newest change that can be undone by itself: undo is the system's, never the assistant's.
  const undoLast = useRef(() => {});
  undoLast.current = () => {
    const last = history.find(
      (entry) => entry.medium === medium && entry.change?.op && undoable(entry),
    );
    if (last) undo(last);
  };
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Escape') escape.current();
      const typing = (event.target as Element | null)?.closest?.(
        'input, textarea, [contenteditable]',
      );
      if (
        event.key.toLowerCase() === 'z' &&
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !typing
      ) {
        event.preventDefault();
        undoLast.current();
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  const change = (next: Medium) => {
    setMedium(next);
    setMarks([]);
    setOps([]);
    setSettled([]);
    queued.current = [];
    setRun(null);
    setSaid('');
    setNote('');
  };

  const status = run
    ? `${said ? `${said} ` : ''}Lab stand-in: working on ${step ? nameOf(step.thing) : ''}, ${run.index + 1} of ${run.steps.length}.`
    : note;
  const telling = pointing.shown || marks.length > 0 || Boolean(run);
  const term = text.trim().toLowerCase();
  const named = term.startsWith('@');
  const find = named ? term.slice(1) : term;
  // Plain text finds things, and a thing found is marked; with marks set, "@" still names another.
  const found =
    (named || (find && !marks.length)) && !run
      ? things.filter((one) => `${one.label} ${one.text}`.toLowerCase().includes(find))
      : [];
  const groups: AskGroup[] = [
    {
      id: 'things',
      label: 'Mark',
      rows: found.map((one) => ({ id: one.id, label: one.label, aside: cut(one.text, 32) })),
    },
  ];

  const above =
    marks.length || run ? (
      <div className="lab-point-above" role="group" aria-label="What is meant">
        {marks.map((one) => (
          <Button
            key={one.n}
            variant="ghost"
            onPress={() => setMarks((all) => all.filter((other) => other !== one))}
          >
            <span className="lab-point-chip">
              <span className="ui-visually-hidden">Remove mark</span>
              <b>{one.n}</b> {labelOf(one)}
            </span>
          </Button>
        ))}
        {run && working && (
          <Button variant="ghost" onPress={leave}>{`Leave ${nameOf(working)} to me`}</Button>
        )}
        {run && (
          <Button variant="ghost" icon="player-stop" onPress={stop}>
            Stop
          </Button>
        )}
      </div>
    ) : undefined;

  // The Peek stands from the start, so a proposal moves nothing; its section lists what waits, each with both answers.
  const sections = [
    {
      id: 'proposals',
      label: 'Proposals',
      icon: 'list-check' as const,
      body: ops.length ? (
        <ul className="lab-point-list">
          {ops.map(({ thing }) => (
            <li key={thing}>
              <span>{nameOf(thing)}</span>
              <Button variant="ghost" onPress={() => keep(thing)}>
                Keep
              </Button>
              <Button variant="ghost" onPress={() => drop(thing)}>
                Drop
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lab-ask-none">No proposals</p>
      ),
    },
    {
      id: 'history',
      label: 'History',
      icon: 'history' as const,
      body: (
        <>
          {focus.length > 0 && (
            <p className="lab-ask-none">{`What concerns ${[...new Set(focus)].map(nameOf).join(', ')}`}</p>
          )}
          <ol className="lab-point-history">
            {shownHistory.map((entry) => (
              <li key={entry.n}>
                <p>
                  <b>{entry.who}</b> {entry.text}
                </p>
                {entry.change?.op && !undoable(entry) && (
                  // Undoing it by itself would meet a later change to its thing (a conflict): going back is the way.
                  <p>A later change or a proposal builds on it.</p>
                )}
                {entry.change && (undoable(entry) || entry.change.after !== work) && (
                  <div>
                    {undoable(entry) && (
                      <Button variant="ghost" onPress={() => undo(entry)}>
                        Undo
                        <span className="ui-visually-hidden">
                          {entry.text.replace(/^Kept: /, '').replace(/, by Assistant$/, '')}
                        </span>
                      </Button>
                    )}
                    {entry.change.after !== work && (
                      <Button variant="ghost" onPress={() => back(entry.change!.after, entry.text)}>
                        Back to here
                        <span className="ui-visually-hidden">{`(after ${entry.text})`}</span>
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
            <li>
              <p>
                <b>Start</b> {medium === 'text' ? 'The report as it was' : 'The episode as it was'}
              </p>
              {(medium === 'text' ? PARAS : START) !== work && (
                <div>
                  <Button
                    variant="ghost"
                    onPress={() => back(medium === 'text' ? PARAS : START, 'the start')}
                  >
                    Back to here<span className="ui-visually-hidden">(the start)</span>
                  </Button>
                </div>
              )}
            </li>
          </ol>
        </>
      ),
    },
  ];
  const pane = useInspectorPane({ mode: 'peek', sectionIds: ['proposals', 'history'] });

  const layer = (
    <PointLayer
      active={pointing.active}
      shown={pointing.shown}
      surface={medium === 'text' ? TEXT : VIDEO}
      marks={marks}
      places={places as 'ground' | 'right'}
      shape={shape as 'box' | 'free'}
      feedback={feedback as 'forward' | 'inverted'}
      fresh={ops.map(({ thing }) => thing)}
      settled={settled}
      working={working}
      presence={presence as 'thing' | 'pointer'}
      form={form as 'straight' | 'fluid'}
      labelOf={labelOf}
      onEngage={pointing.engage}
      onMark={mark}
      onUnmark={(n) => setMarks((all) => all.filter((one) => one.n !== n))}
      onKeep={keep}
      onDrop={drop}
      onSettled={(thing) => setSettled((all) => all.filter((one) => one !== thing))}
    />
  );
  // A press on the thing in work takes it back.
  const takeBack = (event: React.PointerEvent<HTMLElement>) => {
    if (pointing.active || !working) return;
    if (thingAt(event.clientX, event.clientY, event.currentTarget) === working) leave();
  };

  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Point
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Point">
              <Choice
                label="Medium"
                options={MEDIUM}
                value={medium}
                onChange={(id) => change(id as Medium)}
              />
              <Choice label="Places" options={PLACES} value={places} onChange={setPlaces} />
              <Choice label="Shape" options={SHAPE} value={shape} onChange={setShape} />
              <Choice label="Feedback" options={FEEDBACK} value={feedback} onChange={setFeedback} />
              <Choice label="Presence" options={PRESENCE} value={presence} onChange={setPresence} />
              <Choice label="Wait" options={WAIT} value={wait} onChange={setWait} />
              <Choice label="Speech" options={SPEECH} value={speech} onChange={setSpeech} />
              <Choice label="After speaking" options={AFTER} value={after} onChange={setAfter} />
              <Choice label="Form" options={FORM} value={form} onChange={setForm} />
              <Choice label="Hold on touch" options={TOUCH} value={touch} onChange={setTouch} />
            </div>
          </div>
          <p>
            A proposal: the answers are stand-ins. Hold Option and press what you mean, press beside
            it for a place, or drag over several things; two short taps, or the cell of the taken
            bar, latch the mode. Let go and write “shorten”, “move 1 there” or “add a line here”.
            Without marks, “shorten all” runs thing by thing: press the thing in work to take it
            back, Escape stops. In the fluid form a proposal is drawn soft until it is kept. The
            Inspector’s history holds what was said and changed; marks filter it. On touch, hold the
            cell or the edge with one hand and press with the other.
            {speech === 'on' &&
              (canDictate()
                ? ' Dictation uses the browser’s speech recognition; in Chrome the sound goes to the service of the browser’s maker.'
                : ' Dictation is not available in this browser.')}
            {speech === 'on' && speechError && ` Dictation stopped: ${speechError}.`}
          </p>
        </div>
      </div>
      <div className="lab-ask-frame lab-point-frame">
        {touch === 'edge' && (
          // A second way for the touch of the other hand; the key and the bar's cell are the ways a keyboard and a reader take.
          <div
            className="lab-point-edge"
            aria-hidden="true"
            data-held={pointing.shown || undefined}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              pointing.hold(true);
            }}
            onPointerUp={() => pointing.hold(false)}
            onPointerCancel={() => pointing.hold(false)}
          />
        )}
        <LabShell
          path={['Harbor operations', medium === 'text' ? 'Quay report' : 'Episode 1']}
          pane={pane}
          sections={sections}
          slots={{
            actions: [],
            commit: ops.length
              ? {
                  label: ops.length > 1 ? `Keep ${ops.length} changes` : 'Keep change',
                  icon: 'check',
                  run: () => {
                    keepAll(ops);
                    setNote('Kept.');
                  },
                }
              : null,
            remove: ops.length
              ? {
                  label: ops.length > 1 ? `Drop ${ops.length} changes` : 'Drop change',
                  icon: 'trash',
                  run: () => {
                    ops.forEach((op) =>
                      log({ who: 'You', text: `Dropped: ${describe(op)}`, things: [op.thing] }),
                    );
                    setOps([]);
                    setNote('Dropped.');
                  },
                }
              : null,
          }}
          foot={
            run
              ? [
                  {
                    id: 'job',
                    label: `Assistant at work, step ${run.index + 1} of ${run.steps.length}: stop`,
                    icon: 'player-stop',
                    ring: null,
                    run: stop,
                  },
                ]
              : []
          }
          bar={{
            label: 'Search',
            open: search.open,
            show: search.show,
            dismiss: () => search.onOpenChange(false, true),
            node: (
              <AskBar
                label={telling ? 'Tell Assistant' : 'Search'}
                placeholder={status || (pointing.shown ? 'Point at what you mean' : undefined)}
                context={medium === 'text' ? 'Quay report' : 'Episode 1'}
                category="work"
                to={{ icon: telling ? 'ai' : 'search' }}
                onCell={() => pointing.setLatched(!pointing.latched)}
                onCellHold={pointing.hold}
                cellLabel={pointing.latched ? 'Pointing is latched: let go' : 'Latch pointing'}
                above={above}
                groups={groups}
                firstActive={named}
                working={Boolean(run)}
                stay={pointing.active || marks.length > 0}
                value={text}
                open={search.open || pointing.shown || marks.length > 0}
                // The hook holds the field it focuses; here that is a textarea.
                inputRef={search.input as unknown as Ref<HTMLTextAreaElement>}
                moreLabel="More"
                onChange={setText}
                onOpenChange={search.onOpenChange}
                onChoose={(id) => {
                  mark({ kind: 'thing', targets: [id] });
                  setText('');
                  return true;
                }}
                onSend={send}
                onBack={() => {
                  if (marks.length) setMarks(marks.slice(0, -1));
                  else if (pointing.latched) pointing.setLatched(false);
                  else return false;
                  return true;
                }}
              />
            ),
          }}
        >
          <p className="ui-visually-hidden" role="status">
            {marks.length > 0 &&
              `Marked: ${marks.map((one) => `${one.n} ${labelOf(one)}`).join(', ')}. `}
            {status}
          </p>
          {medium === 'text' ? (
            <div className="lab-point-box" data-form={form} onPointerDownCapture={takeBack}>
              <div className="lab-centered lab-ask-work">
                {shownParas.map((one) => {
                  const op = ops.find(({ thing }) => thing === one.id);
                  const before = paras.find(({ id }) => id === one.id)?.text;
                  return (
                    <p key={one.id} data-point={one.id}>
                      {op?.kind === 'edit' && before !== undefined ? (
                        <>
                          <del>{before}</del> <ins>{one.text}</ins>
                        </>
                      ) : op?.kind === 'insert' ? (
                        <ins>{one.text}</ins>
                      ) : (
                        one.text
                      )}
                    </p>
                  );
                })}
              </div>
              {layer}
            </div>
          ) : (
            <div className="lab-point-box vw lab-video" onPointerDownCapture={takeBack}>
              <WorkspaceSplit
                kind="lab-point-video"
                label="Height of the timeline"
                orientation="column"
                ratio="1:1"
                className="vw-split"
                firstClass="vw-player"
                secondClass="vw-timeline"
                first={
                  <Player
                    media={
                      <span className="vp-placeholder">
                        {shownTracks[0].clips.find((c) => time >= c.start && time < c.end)?.text ??
                          'No picture'}
                      </span>
                    }
                    time={time}
                    duration={DURATION}
                    fps={FPS}
                    playing={playing}
                    caption={
                      shownTracks[1].clips.find((c) => time >= c.start && time < c.end)?.text
                    }
                    rate={rate}
                    rates={RATES}
                    muted={muted}
                    onPlaying={setPlaying}
                    onSeek={setTime}
                    onRate={setRate}
                    onMuted={setMuted}
                    labels={{
                      player: 'Player',
                      play: 'Play',
                      pause: 'Pause',
                      position: 'Position',
                      speed: (times) => `Speed, ${times} times`,
                      soundOff: 'Sound off',
                      soundOn: 'Sound on',
                    }}
                  />
                }
                second={
                  <div className="lab-video-timeline">
                    <Timeline
                      label="Timeline"
                      fps={FPS}
                      snap={SNAP}
                      shortest={SHORTEST}
                      apart={APART}
                      tracks={shownTracks}
                      time={time}
                      duration={DURATION}
                      zoom={100}
                      activeTrack={active}
                      selected={selected}
                      follow={playing}
                      onSeek={setTime}
                      onSelect={(trackId, id) => {
                        setActive(trackId);
                        setSelected(id);
                      }}
                      onChange={(trackId, next) => {
                        const changed = tracks.map((track) =>
                          track.id === trackId
                            ? {
                                ...track,
                                clips: track.clips.map((old) => (old.id === next.id ? next : old)),
                              }
                            : track,
                        );
                        setTracks(changed);
                        // A change by hand is a line of the history too: it is the person's, and later undos respect it.
                        log({
                          who: 'You',
                          text: `Changed ${nameOf(next.id)} by hand`,
                          things: [next.id],
                          change: { before: tracks, after: changed },
                        });
                      }}
                      // Adding by hand is the video Lab's; here a clip is added by pointing at a time.
                      onAdd={() => {}}
                    />
                  </div>
                }
              />
              {layer}
            </div>
          )}
        </LabShell>
      </div>
    </div>
  );
}
