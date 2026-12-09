import { useEffect, useRef, useState } from 'react';
import {
  Player,
  TextField,
  Timeline,
  WorkspaceSplit,
  useAnchorSearch,
  useInspectorPane,
  useMediaKeys,
} from '@lun-ds/ui';
import { LabShell } from './lab-shell';
import { replaceIn, useReplace } from './lab-replace';
import { ReviewOverlay, useReview, type Finding, type Thread, PAGE } from './lab-review';
import {
  APART,
  DURATION,
  FPS,
  RATES,
  SHORTEST,
  SNAP,
  TRACKS,
  snap,
  timecode,
  type Clip,
  type Track,
} from './video-sample';
import './video.css';

/*
 * The video Workspace (the sample of video.html) carrying the review layer: the targets are the subtitle
 * lines, findings come from a check and stand as the Timeline's own warning line on the clip (VW7), a comment's pin sits on its
 * clip, and the Anchor finds and replaces in the subtitles.
 */
const TEXT_TRACKS = ['en', 'de', 'fr'];
const LIMIT = 42;
// The review layer owns the findings here: the sample's own finding is dropped.
const START: readonly Track[] = TRACKS.map((track) => ({
  ...track,
  clips: track.clips.map((clip) => ({ ...clip, finding: undefined })),
}));
const SEED: Thread[] = [
  {
    id: 'episode-page',
    target: PAGE,
    author: 'jordan',
    at: '08:40',
    text: 'The cut runs 4 seconds over the slot.',
    resolved: false,
    replies: [],
  },
  {
    id: 'video-cranes',
    target: 'de1',
    author: 'maya',
    at: '14:55',
    text: 'Does “bewegten sich” fit the picture of the cranes?',
    resolved: false,
    replies: [],
  },
];

const label = (track: Track, index: number) => `${track.name} ${index + 1}`;

/** The lab's subtitle check: a line longer than two short lines on screen. */
function checkLines(tracks: readonly Track[]): Finding[] {
  return tracks
    .filter(({ id }) => TEXT_TRACKS.includes(id))
    .flatMap((track) =>
      track.clips.flatMap((clip) =>
        clip.text.length > LIMIT
          ? [{ target: clip.id, reason: `Longer than two lines: ${clip.text.length} characters` }]
          : [],
      ),
    );
}

export function VideoLab() {
  const [tracks, setTracks] = useState(START);
  const [time, setTime] = useState(13.4);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [active, setActive] = useState('de');
  const [selected, setSelected] = useState<string | null>('de3');
  const search = useAnchorSearch();
  const [heights, setHeights] = useState<Record<string, number>>({});
  const paneRef = useRef<ReturnType<typeof useInspectorPane> | null>(null);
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

  // Every clip can carry a comment; findings and replacing concern the subtitle lines.
  const clips = tracks.flatMap((track) =>
    track.clips.map((clip, index) => ({ track, clip, id: clip.id, label: label(track, index) })),
  );
  const lines = clips.filter(({ track }) => TEXT_TRACKS.includes(track.id));
  const track = tracks.find((entry) => entry.id === active)!;
  const clip = track.clips.find((entry) => entry.id === selected);
  const nowIn = (id: string) =>
    tracks
      .find((entry) => entry.id === id)
      ?.clips.find((entry) => time >= entry.start && time < entry.end)?.text;
  const show = (id: string) => {
    const line = clips.find((entry) => entry.id === id);
    if (!line) return;
    setActive(line.track.id);
    setSelected(id);
    setTime(line.clip.start);
  };
  const change = (trackId: string, next: Clip) =>
    setTracks((all) =>
      all.map((entry) =>
        entry.id === trackId
          ? { ...entry, clips: entry.clips.map((old) => (old.id === next.id ? next : old)) }
          : entry,
      ),
    );

  // Adding, splitting and removing a clip work as on video.html.
  const add = (trackId: string, at: number) => {
    const id = `${trackId}${Date.now()}`;
    setTracks((all) =>
      all.map((entry) =>
        entry.id === trackId
          ? {
              ...entry,
              clips: [
                ...entry.clips,
                {
                  id,
                  start: at,
                  end: at + 2,
                  text: entry.kind === 'text' ? 'New line' : 'New clip',
                },
              ].sort((a, b) => a.start - b.start),
            }
          : entry,
      ),
    );
    setActive(trackId);
    setSelected(id);
  };
  const split = () => {
    const cut = snap(time);
    const whole = track.clips.find(
      (entry) => cut - entry.start >= SHORTEST && entry.end - cut >= SHORTEST,
    );
    if (!whole) return;
    const gap = track.kind === 'text' ? APART : 0;
    setTracks((all) =>
      all.map((entry) =>
        entry.id === track.id
          ? {
              ...entry,
              clips: entry.clips.flatMap((old) =>
                old.id === whole.id
                  ? [
                      { ...old, end: cut - gap },
                      { ...old, id: `${old.id}b${Date.now()}`, start: cut },
                    ]
                  : [old],
              ),
            }
          : entry,
      ),
    );
  };
  const remove = () => {
    setTracks((all) =>
      all.map((entry) => ({ ...entry, clips: entry.clips.filter((old) => old.id !== selected) })),
    );
    setSelected(null);
  };

  const review = useReview({
    targets: clips,
    selected: clips.some(({ id }) => id === selected) ? selected : null,
    reveal: show,
    open: (section) => paneRef.current?.select(section, true),
    seed: SEED,
    page: 'Episode 1',
    kind: 'Clip',
    check: () => checkLines(tracks),
    version: JSON.stringify(lines.map(({ clip }) => clip.text)),
  });
  const replace = useReplace({
    context: 'Episode 1 subtitles',
    texts: lines.map(({ id, label: name, clip: line }) => ({
      id,
      target: id,
      label: name,
      text: line.text,
    })),
    apply: (request) => {
      const before = tracks;
      setTracks((all) =>
        all.map((entry) =>
          TEXT_TRACKS.includes(entry.id)
            ? {
                ...entry,
                clips: entry.clips.map((old) => ({
                  ...old,
                  text: replaceIn(old.text, old.id, request),
                })),
              }
            : entry,
        ),
      );
      return () => setTracks(before);
    },
    reveal: ({ target }) => show(target),
    closeSearch: () => search.setOpen(false),
  });
  // The findings the layer shows stand on the clips as the Timeline's own line.
  const shown = tracks.map((entry) => ({
    ...entry,
    clips: entry.clips.map((line) => {
      const reasons = review.marks.find((mark) => mark.target === line.id)?.findings ?? [];
      return reasons.length ? { ...line, finding: reasons.join('; ') } : line;
    }),
  }));

  useMediaKeys({
    time,
    duration: DURATION,
    fps: FPS,
    playing,
    onPlaying: setPlaying,
    onSeek: setTime,
    starts: track.clips.map((entry) => entry.start),
    onAdd: () => add(active, snap(time)),
    onSplit: split,
    onRemove: () => clip && remove(),
    // The keys belong to the Workspace, not to the element that has focus (owner, 2026-11-27).
    workspace: true,
  });

  const sections = [
    ...(clip
      ? [
          {
            id: 'line',
            label: 'Line',
            icon: 'file' as const,
            body: (
              <div className="vw-details">
                <TextField
                  key={clip.id}
                  label={track.kind === 'text' ? 'Text' : 'Name'}
                  showLabel
                  value={clip.text}
                  onChange={(text) => change(active, { ...clip, text })}
                />
                <dl className="vw-facts">
                  {(
                    [
                      ['In', timecode(clip.start)],
                      ['Out', timecode(clip.end)],
                      ['Length', `${(clip.end - clip.start).toFixed(1)} s`],
                      ['Track', track.name],
                    ] as const
                  ).map(([name, value]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ),
          },
        ]
      : []),
    ...review.sections,
  ];
  const pane = useInspectorPane({ mode: 'peek', sectionIds: sections.map(({ id }) => id) });
  paneRef.current = pane;

  return (
    <LabShell
      path={['Harbour documentary', 'Episode 1']}
      pane={pane}
      sections={sections}
      slots={{
        actions: replace.open ? [] : review.peekActions,
        commit: replace.commit,
        remove: null,
      }}
      anchor={{
        label: 'Search',
        context: 'Episode 1',
        ...search,
        inputRef: search.input,
        clearLabel: 'Clear',
        moreLabel: 'More matches',
        emptyLabel: 'No matches',
        providers: replace.providers,
        onChoose: replace.onChoose,
      }}
      stage={replace.stage}
      closeStage={replace.close}
      feedback={review.feedback || replace.feedback}
    >
      <div className="vw lab-video">
        <WorkspaceSplit
          kind="lab-video"
          label="Height of the timeline"
          orientation="column"
          ratio="1:1"
          className="vw-split"
          firstClass="vw-player"
          secondClass="vw-timeline"
          first={
            <Player
              media={<span className="vp-placeholder">{nowIn('v') ?? 'No picture'}</span>}
              time={time}
              duration={DURATION}
              fps={FPS}
              playing={playing}
              caption={nowIn(track.kind === 'text' ? track.id : 'de')}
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
                tracks={shown}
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
                onChange={change}
                onAdd={add}
                heights={heights}
                onHeight={(id, height) =>
                  setHeights((previous) => {
                    const next = { ...previous };
                    if (height === null) delete next[id];
                    else next[id] = height;
                    return next;
                  })
                }
              />
              <ReviewOverlay
                review={review}
                find={(box, target) =>
                  box.querySelector<HTMLElement>(`[data-clip="${CSS.escape(target)}"]`)
                }
                place={(element, frame) => {
                  const rect = element.getBoundingClientRect();
                  return { pin: { top: rect.top - frame.top, left: rect.right - frame.left } };
                }}
              />
            </div>
          }
        />
      </div>
    </LabShell>
  );
}
