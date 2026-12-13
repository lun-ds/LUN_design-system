import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Splitter } from './Splitter';

/**
 * the Timeline of the video Workspace (VW1, VW2, VW3, VW5), ported from `gallery/src/video.tsx`. One ruler,
 * one row per track, the playhead over all of them. It scrolls both ways in one container with the ruler and the track names
 * staying in place, and draws only the clips and marks in view, so that a two-hour file with 10,000 clips stays smooth. A clip
 * is moved by its body and drawn by its edges; the change is shown while the hand moves and given to the product once, when
 * the hand lets go. It knows nothing of media: the product gives the time and takes the changes.
 */
/** A point of a curve: the time in seconds from the start of its clip, and a value from 0 to 1. */
export type TimelinePoint = { at: number; value: number };
export type TimelineClip = {
  id: string;
  start: number;
  end: number;
  text: string;
  /** What is wrong with the clip, in words: a line along its lower edge, the words in its tooltip. */
  finding?: string;
  /** The loudness of a sound clip, 0 to 1, evenly over the clip. Without it a sound clip has no wave. */
  peaks?: readonly number[];
  /** The curve of a value track, by time. Alpha (LUN-12.35). */
  points?: readonly TimelinePoint[];
};
export type TimelineTrack = {
  id: string;
  name: string;
  note?: string;
  /**
   * What the track holds: picture, sound, words, or (alpha, LUN-12.35) a state, whose clips are the stretches that are on, or a
   * value, whose clips carry a curve. It decides how its clips are drawn and which colour marks it.
   */
  kind: 'video' | 'audio' | 'text' | 'state' | 'value';
  clips: readonly TimelineClip[];
};

/** Pixels per second at 100 %; the same value as the token `--timeline-per-second`. */
const PER_SECOND = 40;
/** How far beyond the view clips and marks are still drawn, in pixels, so that scrolling never shows a gap. */
const BEYOND = 400;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** A wave drawn from the clip's peaks: one stroke per peak, in a box as wide as the peaks and 100 high. */
function wave(peaks: readonly number[]) {
  let d = '';
  for (let index = 0; index < peaks.length; index++) {
    const size = 0.04 + 0.92 * clamp(peaks[index] ?? 0, 0, 1);
    d += `M${index + 0.5} ${50 - size * 50}V${50 + size * 50}`;
  }
  return d;
}

type Grip = 'body' | 'start' | 'end';

const round = (value: number) => Math.round(value * 100) / 100;
/** Half of what a point's handle is to hit, in px; the same value as half the token `--target-floor`. */
const REACH = 12;

/**
 * The curve of a value clip: a line through its points, and, where the product takes the changes, a handle on each point. Pointer,
 * arrows and Delete edit it; a double press on the curve sets a point. The handles stop what they take from the clip under them, so a
 * press on a point never moves the clip.
 */
function Curve({
  clip,
  points,
  per,
  editable,
  label,
  onMove,
  onDone,
}: {
  clip: TimelineClip;
  points: readonly TimelinePoint[];
  per: number;
  editable: boolean;
  label: (clip: TimelineClip, point: TimelinePoint) => string;
  onMove: (points: readonly TimelinePoint[]) => void;
  onDone: (points: readonly TimelinePoint[]) => void;
}) {
  const length = clip.end - clip.start;
  const held = (x: number) => clamp(x, REACH, Math.max(REACH, length * per - REACH));
  const set = (index: number, next: TimelinePoint) => {
    const low = points[index - 1]?.at ?? 0;
    const high = points[index + 1]?.at ?? length;
    const placed = { at: round(clamp(next.at, low, high)), value: round(clamp(next.value, 0, 1)) };
    return points.map((point, i) => (i === index ? placed : point));
  };
  return (
    <div className="ui-timeline-curve">
      <svg viewBox={`0 0 ${length} 100`} preserveAspectRatio="none" aria-hidden="true">
        <polyline points={points.map((p) => `${p.at},${100 - p.value * 100}`).join(' ')} />
      </svg>
      {editable && (
        <>
          <i className="ui-timeline-curve-add" />
          {points.map((point, index) => (
            <button
              key={index}
              type="button"
              className="ui-timeline-point"
              aria-label={label(clip, point)}
              style={
                {
                  // The handle stays wholly inside the clip; its dot stays where the point is (`--off`).
                  left: held(point.at * per),
                  top: `${100 - point.value * 100}%`,
                  '--off': `${point.at * per - held(point.at * per)}px`,
                } as CSSProperties
              }
              onPointerDown={(event) => {
                event.stopPropagation();
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const box = event.currentTarget.parentElement!.getBoundingClientRect();
                onMove(
                  set(index, {
                    at: (event.clientX - box.left) / per,
                    value: 1 - (event.clientY - box.top) / box.height,
                  }),
                );
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId))
                  event.currentTarget.releasePointerCapture(event.pointerId);
                onDone(points);
              }}
              onKeyDown={(event) => {
                const fine = event.shiftKey ? 10 : 1;
                const by: Record<string, [number, number]> = {
                  ArrowUp: [0, 0.01 * fine],
                  ArrowDown: [0, -0.01 * fine],
                  ArrowLeft: [-0.1 * fine, 0],
                  ArrowRight: [0.1 * fine, 0],
                };
                const key = by[event.key];
                if (key) {
                  event.preventDefault();
                  event.stopPropagation();
                  onDone(set(index, { at: point.at + key[0], value: point.value + key[1] }));
                } else if (event.key === 'Delete' || event.key === 'Backspace') {
                  event.preventDefault();
                  event.stopPropagation();
                  onDone(points.filter((_, i) => i !== index));
                }
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}

export function Timeline({
  label,
  tracks,
  time,
  duration,
  zoom,
  fps,
  activeTrack,
  selected,
  follow,
  snap = 0.1,
  shortest = 0.5,
  apart = 0.04,
  onSeek,
  onSelect,
  onChange,
  onAdd,
  heights = {},
  onHeight,
  heightLabel = (name: string) => `${name} track height`,
  chosen = [],
  onChoose,
  onChangeMany,
  range = null,
  onPoints,
  pointLabel = (clip, point) =>
    `${clip.text}: ${point.at.toFixed(2)} s, ${Math.round(point.value * 100)} %`,
}: {
  label: string;
  tracks: readonly TimelineTrack[];
  time: number;
  duration: number;
  /** Percent; 100 draws 40 px per second. */
  zoom: number;
  /** Frames per second: every time the Timeline gives back stands on a whole frame. */
  fps: number;
  activeTrack: string;
  selected: string | null;
  /** While it plays: the view turns a page when the playhead reaches its right edge. */
  follow: boolean;
  snap?: number;
  shortest?: number;
  /** The least room between two clips of words; picture and sound may touch. */
  apart?: number;
  onSeek: (time: number) => void;
  onSelect: (track: string, clip: string | null) => void;
  onChange: (track: string, clip: TimelineClip) => void;
  onAdd: (track: string, at: number) => void;
  /** Heights the person gave tracks, in px by track id; a track without one keeps `--timeline-lane`. */
  heights?: Readonly<Record<string, number>>;
  /**
   * With it, the lower edge of each track's name is a handle, as in editing programs: drag it, or focus it and use the arrows; a
   * double press gives the track its own height back (null). The product keeps the heights.
   */
  onHeight?: (track: string, height: number | null) => void;
  /** The accessible name of a track's height handle. */
  heightLabel?: (name: string) => string;
  /** VW9: clips chosen together on the active track, besides `selected`. */
  chosen?: readonly string[];
  /** With it, Shift or Cmd/Ctrl and a press on a clip add it to the chosen clips or take it away; a plain press leaves only one. */
  onChoose?: (clips: string[]) => void;
  /**
   * VW9: called once when the hand lets go of a group (chosen clips moved together, or a ripple with Alt that moved the later clips of
   * the track too), with every clip that moved. Without it, `onChange` is called for each.
   */
  onChangeMany?: (track: string, clips: TimelineClip[]) => void;
  /** VW10: an In/Out range in seconds, drawn on the ruler and as two lines over the tracks; the product plays and loops it. */
  range?: { start: number; end: number } | null;
  /**
   * Alpha (LUN-12.35): with it, the points of a curve can be edited: dragged between their neighbours, moved with the arrows (up and
   * down by 0.01, Shift 0.1; left and right by 0.1 s, Shift 1 s), taken away with Delete, set with a double press on the curve. It is
   * called once, when the hand lets go or a key step is done, with the curve as it now is.
   */
  onPoints?: (track: string, clip: string, points: readonly TimelinePoint[]) => void;
  /** The accessible name of a point of a curve. */
  pointLabel?: (clip: TimelineClip, point: TimelinePoint) => string;
}) {
  const box = useRef<HTMLElement>(null);
  /** The height of a lane of each kind in px, as the stylesheet gives it: the start of a drawn height of a track of that kind. */
  const [lanes, setLanes] = useState<Readonly<Record<string, number>>>({});
  useLayoutEffect(() => {
    const read: Record<string, number> = {};
    box.current?.querySelectorAll<HTMLElement>('.ui-timeline-track').forEach((track) => {
      const lane = track.querySelector<HTMLElement>('.ui-timeline-lane:not([style*="height"])');
      if (lane && track.dataset.kind)
        read[track.dataset.kind] = lane.getBoundingClientRect().height;
    });
    setLanes((now) =>
      Object.keys(read).every((kind) => now[kind] === read[kind]) ? now : { ...now, ...read },
    );
  }, [tracks.length, Object.keys(heights).length]);
  const per = (PER_SECOND * zoom) / 100;
  /** The clips as they are while the hand moves them, by id. */
  const [preview, setPreview] = useState<Readonly<Record<string, TimelineClip>>>({});
  /** The curve of one clip as the hand moves its points, until it is let go. */
  const [curve, setCurve] = useState<{ clip: string; points: readonly TimelinePoint[] } | null>(
    null,
  );
  const [view, setView] = useState({ left: 0, width: 0 });
  const drag = useRef<{
    x: number;
    grip: Grip;
    track: TimelineTrack;
    clip: TimelineClip;
    /** The clips that move with the one pressed: the chosen ones of its track, or itself. */
    group: readonly TimelineClip[];
    moved: boolean;
  } | null>(null);
  const frame = (value: number) => Math.round(value * fps) / fps;
  const fit = (value: number) => frame(Math.round(value / snap) * snap);

  // The part of the time in view, kept while scrolling and resizing; one frame of the screen at most.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    let request = 0;
    const read = () => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(() =>
        setView({ left: element.scrollLeft, width: element.clientWidth }),
      );
    };
    read();
    element.addEventListener('scroll', read, { passive: true });
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => {
      cancelAnimationFrame(request);
      element.removeEventListener('scroll', read);
      observer.disconnect();
    };
  }, []);

  // While it plays, the playhead stays in sight: the view turns a page when it reaches the right edge.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element || !follow) return;
    const names = element.querySelector<HTMLElement>('.ui-timeline-corner')?.offsetWidth ?? 0;
    const head = time * per;
    const [left, room] = [element.scrollLeft, element.clientWidth - names];
    if (head < left || head > left + room - names / 4)
      element.scrollLeft = Math.max(0, head - room * 0.2);
  }, [time, per, follow]);

  const from = Math.max(0, (view.left - BEYOND) / per);
  const to = (view.left + view.width + BEYOND) / per;
  const shown = useMemo(
    () =>
      tracks.map((track) =>
        track.clips.filter(
          (clip) =>
            (clip.end >= from && clip.start <= to) || clip.id in preview || clip.id === selected,
        ),
      ),
    [tracks, from, to, preview, selected],
  );

  const at = (event: { clientX: number }) => {
    const lane = box.current!.querySelector('.ui-timeline-ruler-lane')!.getBoundingClientRect();
    return clamp((event.clientX - lane.left) / per, 0, duration);
  };
  const step = zoom >= 150 ? 1 : zoom >= 75 ? 5 : 10;
  const marks: number[] = [];
  for (let mark = Math.floor(from / step) * step; mark <= Math.min(duration, to); mark += step)
    marks.push(mark);
  const clock = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const rest = `${Math.floor(seconds / 60) % 60}:${String(seconds % 60).padStart(2, '0')}`;
    return hours ? `${hours}:${rest.padStart(5, '0')}` : rest;
  };

  return (
    <section
      ref={box}
      className="ui-timeline"
      aria-label={label}
      style={{ '--timeline-zoom': per / PER_SECOND } as CSSProperties}
    >
      <div
        className="ui-timeline-grid"
        style={{ width: `calc(var(--timeline-names) + ${duration * per}px)` }}
      >
        <div className="ui-timeline-ruler">
          <span className="ui-timeline-corner">{zoom} %</span>
          <div
            className="ui-timeline-ruler-lane"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              onSeek(frame(at(event)));
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) onSeek(frame(at(event)));
            }}
          >
            {marks.map((mark) => (
              <span key={mark} className="ui-timeline-mark" style={{ left: mark * per }}>
                {clock(mark)}
              </span>
            ))}
            {range && (
              <i
                className="ui-timeline-range"
                style={{ left: range.start * per, width: (range.end - range.start) * per }}
              />
            )}
            <i className="ui-timeline-head" style={{ left: time * per }} />
          </div>
        </div>
        {tracks.map((track, index) => (
          <div
            className="ui-timeline-track"
            key={track.id}
            data-kind={track.kind}
            data-active={track.id === activeTrack || undefined}
          >
            <div className="ui-timeline-label">
              <button
                type="button"
                className="ui-timeline-name"
                data-keeps-inspector=""
                aria-pressed={track.id === activeTrack}
                onClick={() => onSelect(track.id, null)}
              >
                <span>
                  <i className="ui-timeline-kind" />
                  {track.name}
                </span>
                {track.note && <small>{track.note}</small>}
              </button>
              {onHeight && (
                <div className="ui-timeline-height">
                  <Splitter
                    label={heightLabel(track.name)}
                    orientation="horizontal"
                    value={heights[track.id] ?? (lanes[track.kind] || 48)}
                    min={24}
                    max={240}
                    onChange={(height) => onHeight(track.id, Math.round(height))}
                    onReset={() => onHeight(track.id, null)}
                  />
                </div>
              )}
            </div>
            <div className="ui-timeline-lanes">
              <div
                className="ui-timeline-lane"
                style={heights[track.id] ? { height: heights[track.id] } : undefined}
                onDoubleClick={(event) => {
                  // A double press on a curve sets a point. The lane holds the pointer of a press on a clip, so the curve is found by place.
                  const hit =
                    onPoints && track.kind === 'value'
                      ? document
                          .elementsFromPoint(event.clientX, event.clientY)
                          .find((element) => element.classList.contains('ui-timeline-curve-add'))
                      : undefined;
                  const clip = track.clips.find(
                    (entry) => entry.id === hit?.closest<HTMLElement>('[data-clip]')?.dataset.clip,
                  );
                  if (hit && clip) {
                    const box = hit.getBoundingClientRect();
                    const point = {
                      at: round(clamp((event.clientX - box.left) / per, 0, clip.end - clip.start)),
                      value: round(clamp(1 - (event.clientY - box.top) / box.height, 0, 1)),
                    };
                    onPoints!(
                      track.id,
                      clip.id,
                      [...(clip.points ?? []), point].sort((a, b) => a.at - b.at),
                    );
                    return;
                  }
                  if (event.target === event.currentTarget) onAdd(track.id, fit(at(event)));
                }}
                onPointerDown={(event) => {
                  const element = (event.target as Element).closest<HTMLElement>('[data-clip]');
                  const clip = track.clips.find((entry) => entry.id === element?.dataset.clip);
                  if (!clip || !element) return;
                  // Shift or Cmd/Ctrl adds a clip to the chosen ones or takes it away; nothing moves.
                  if (onChoose && (event.shiftKey || event.metaKey || event.ctrlKey)) {
                    const now = new Set(chosen.length ? chosen : selected ? [selected] : []);
                    if (now.has(clip.id)) now.delete(clip.id);
                    else now.add(clip.id);
                    onChoose([...now]);
                    return;
                  }
                  const together = chosen.includes(clip.id)
                    ? track.clips.filter((entry) => chosen.includes(entry.id))
                    : [clip];
                  if (!chosen.includes(clip.id) && chosen.length) onChoose?.([]);
                  const rect = element.getBoundingClientRect();
                  const grip: Grip =
                    event.clientX - rect.left < 8
                      ? 'start'
                      : rect.right - event.clientX < 8
                        ? 'end'
                        : 'body';
                  drag.current = {
                    x: event.clientX,
                    grip,
                    track,
                    clip,
                    group: grip === 'body' ? together : [clip],
                    moved: false,
                  };
                  onSelect(track.id, clip.id);
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const now = drag.current;
                  if (!now) return;
                  const dx = event.clientX - now.x;
                  // A drag starts after 4 px, so that a press alone never moves a clip.
                  if (!now.moved && Math.abs(dx) < 4) return;
                  now.moved = true;
                  const room = now.track.kind === 'text' ? apart : 0;
                  const by = dx / per;
                  if (now.grip === 'body') {
                    // The group keeps its intervals. With Alt (ripple) every later clip of the track moves with it.
                    const first = Math.min(...now.group.map((entry) => entry.start));
                    const last = Math.max(...now.group.map((entry) => entry.end));
                    const moving = new Set(now.group.map((entry) => entry.id));
                    if (event.altKey)
                      for (const other of now.track.clips)
                        if (other.start >= last) moving.add(other.id);
                    const span = now.track.clips.filter((entry) => moving.has(entry.id));
                    const end = Math.max(...span.map((entry) => entry.end));
                    let [before, after] = [0, duration];
                    for (const other of now.track.clips) {
                      if (moving.has(other.id)) continue;
                      if (other.end <= first) before = Math.max(before, other.end + room);
                      else if (other.start >= end) after = Math.min(after, other.start - room);
                    }
                    const start = clamp(fit(first + by), before, after - (end - first));
                    const shift = start - first;
                    setPreview(
                      Object.fromEntries(
                        span.map((entry) => [
                          entry.id,
                          { ...entry, start: entry.start + shift, end: entry.end + shift },
                        ]),
                      ),
                    );
                    return;
                  }
                  let [before, after] = [0, duration];
                  for (const other of now.track.clips) {
                    if (other.id === now.clip.id) continue;
                    if (other.end <= now.clip.start) before = Math.max(before, other.end + room);
                    else if (other.start >= now.clip.end)
                      after = Math.min(after, other.start - room);
                  }
                  let { start, end } = now.clip;
                  if (now.grip === 'start') start = clamp(fit(start + by), before, end - shortest);
                  else end = clamp(fit(end + by), start + shortest, after);
                  setPreview({ [now.clip.id]: { ...now.clip, start, end } });
                }}
                onPointerUp={() => {
                  const moved = Object.values(preview);
                  const track = drag.current?.track.id;
                  if (drag.current?.moved && track && moved.length) {
                    if (moved.length > 1 && onChangeMany) onChangeMany(track, moved);
                    else for (const clip of moved) onChange(track, clip);
                  }
                  drag.current = null;
                  setPreview({});
                }}
              >
                {shown[index]!.map((entry) => {
                  const clip = preview[entry.id] ?? entry;
                  return (
                    <div
                      key={clip.id}
                      className="ui-timeline-clip"
                      data-clip={clip.id}
                      data-keeps-inspector=""
                      data-selected={clip.id === selected || chosen.includes(clip.id) || undefined}
                      data-now={(time >= clip.start && time < clip.end) || undefined}
                      title={clip.finding}
                      style={{ left: clip.start * per, width: (clip.end - clip.start) * per }}
                    >
                      {track.kind === 'audio' && clip.peaks && clip.peaks.length > 0 && (
                        <svg
                          className="ui-timeline-wave"
                          viewBox={`0 0 ${clip.peaks.length} 100`}
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <path d={wave(clip.peaks)} />
                        </svg>
                      )}
                      {track.kind === 'value' && (
                        <Curve
                          clip={clip}
                          points={curve?.clip === clip.id ? curve.points : (clip.points ?? [])}
                          per={per}
                          editable={Boolean(onPoints)}
                          label={pointLabel}
                          onMove={(points) => setCurve({ clip: clip.id, points })}
                          onDone={(points) => {
                            setCurve(null);
                            onPoints?.(track.id, clip.id, points);
                          }}
                        />
                      )}
                      <span>{clip.text}</span>
                      {clip.finding && <i className="ui-timeline-finding" />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
        {range &&
          [range.start, range.end].map((edge) => (
            <i
              key={edge}
              className="ui-timeline-edge"
              style={{ left: `calc(var(--timeline-names) + ${edge * per}px)` }}
            />
          ))}
        <i
          className="ui-timeline-playhead"
          style={{ left: `calc(var(--timeline-names) + ${time * per}px)` }}
        />
      </div>
    </section>
  );
}
