import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AnchorBar,
  DialogHost,
  InspectorFrame,
  PeekFrame,
  Player,
  Timeline,
  WorkspaceSplit,
  RailFrame,
  ShellFrame,
  TextField,
  peekIsEmpty,
  useAnchorSearch,
  useInspectorPane,
  useMediaKeys,
  WorkspacePath,
  useShellEsc,
  type InspectorPart,
  type PeekSlots,
} from '../../packages/ui/src';
import { SIZES, type Size } from './manifest';
import {
  APART,
  DURATION,
  FPS,
  RATES,
  SHORTEST,
  SNAP,
  TRACKS,
  ZOOMS,
  clamp,
  snap,
  timecode,
  type Clip,
} from './video-sample';
import './video.css';
import './theme';

/**
 * the video Workspace to try. Two parts that stand alone: the Player (picture, caption, transport) and the
 * Timeline (ruler, tracks, clips, playhead). A product takes one or both; together they share only the time. Nothing here is
 * part of the package. The picture is a placeholder and the clock is simulated: no media is loaded.
 */

/* ------------------------------------------------------------- Workspace */

type State = { show: 'both' | 'player' | 'timeline'; size: Size; zoom: string };
function read(): State {
  const params = new URLSearchParams(location.search);
  const pick = <T extends string>(key: string, values: readonly T[], fallback: T) =>
    values.includes(params.get(key) as T) ? (params.get(key) as T) : fallback;
  return {
    show: pick('show', ['both', 'player', 'timeline'], 'both'),
    size: pick('size', SIZES, 'm'),
    zoom: pick('zoom', ZOOMS.map(String), '100'),
  };
}

function Video() {
  const [state, setState] = useState(read);
  const [tracks, setTracks] = useState(TRACKS);
  const [time, setTime] = useState(13.4);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const setHeight = (id: string, height: number | null) =>
    setHeights((now) => {
      const next = { ...now };
      if (height === null) delete next[id];
      else next[id] = height;
      return next;
    });
  const [active, setActive] = useState('de');
  const [selected, setSelected] = useState<string | null>('de3');
  // VW9: clips chosen together; VW10: an In/Out range and whether it repeats.
  const [chosen, setChosen] = useState<string[]>([]);
  const [range, setRange] = useState<{ start: number; end: number } | null>(null);
  const [loop, setLoop] = useState(false);
  const [size, setSize] = useState<number | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const search = useAnchorSearch();
  const zoom = Number(state.zoom);
  useEffect(() => {
    document.documentElement.dataset.density = state.size;
    history.replaceState(null, '', `?${new URLSearchParams(state)}`);
  }, [state]);
  // The simulated clock. With real media the product's player gives the time.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      setTime((value) => {
        const next = value + ((now - last) / 1000) * rate;
        last = now;
        if (loop && range && next >= range.end) return range.start;
        if (next >= DURATION) setPlaying(false);
        return Math.min(DURATION, next);
      });
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, rate, loop, range]);

  const track = tracks.find((entry) => entry.id === active)!;
  const clip = track.clips.find((entry) => entry.id === selected);
  const nowIn = (id: string) =>
    tracks
      .find((entry) => entry.id === id)
      ?.clips.find((entry) => time >= entry.start && time < entry.end)?.text;
  // The caption in the picture is the one of the text track worked on last.
  const [captions, setCaptions] = useState('de');
  if (track.kind === 'text' && captions !== track.id) setCaptions(track.id);
  const caption = nowIn(captions);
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
                      { ...old, id: `${old.id}b${Date.now()}`, start: cut, finding: undefined },
                    ]
                  : [old],
              ),
            }
          : entry,
      ),
    );
  };
  const changeMany = (trackId: string, moved: Clip[]) =>
    setTracks((all) =>
      all.map((entry) =>
        entry.id === trackId
          ? {
              ...entry,
              clips: entry.clips.map((old) => moved.find((clip) => clip.id === old.id) ?? old),
            }
          : entry,
      ),
    );
  const mark = (edge: 'start' | 'end') =>
    setRange((now) => {
      const at = snap(time);
      const next = { start: now?.start ?? 0, end: now?.end ?? DURATION, [edge]: at };
      return next.end > next.start ? next : null;
    });
  const change = (trackId: string, next: Clip) =>
    setTracks((all) =>
      all.map((entry) =>
        entry.id === trackId
          ? { ...entry, clips: entry.clips.map((old) => (old.id === next.id ? next : old)) }
          : entry,
      ),
    );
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
  const remove = () => {
    setTracks((all) =>
      all.map((entry) => ({ ...entry, clips: entry.clips.filter((old) => old.id !== selected) })),
    );
    setSelected(null);
  };
  const zoomBy = (by: number) =>
    setState({
      ...state,
      zoom: String(ZOOMS[clamp(ZOOMS.indexOf(zoom) + by, 0, ZOOMS.length - 1)]),
    });

  const parts: InspectorPart[] = clip
    ? [
        {
          id: 'line',
          label: 'Line',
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
              {clip.finding && <p className="vw-finding">{clip.finding}</p>}
            </div>
          ),
        },
      ]
    : [];
  const sections = parts.map((part) => ({ id: part.id, label: part.label, icon: 'file' as const }));
  const pane = useInspectorPane({ mode: 'peek', sectionIds: sections.map((entry) => entry.id) });
  useShellEsc({ search: search.esc, inspector: pane.esc });
  const withTimeline = state.show !== 'player';
  const slots: PeekSlots = {
    actions: withTimeline
      ? [
          {
            id: 'new',
            label: 'New clip at the playhead',
            icon: 'plus',
            run: () => add(active, snap(time)),
          },
          { id: 'out', label: 'Show more time', icon: 'zoom-out', run: () => zoomBy(-1) },
          { id: 'in', label: 'Show less time', icon: 'zoom-in', run: () => zoomBy(1) },
        ]
      : [],
    commit: null,
    remove: clip && withTimeline ? { label: 'Delete the clip', icon: 'trash', run: remove } : null,
  };

  const keys = useMediaKeys({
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
    onMarkIn: () => mark('start'),
    onMarkOut: () => mark('end'),
    // The keys belong to the Workspace, wherever the pointer left focus (owner, 2026-11-27).
    workspace: true,
  });
  return (
    <div className="video-lab">
      <form className="video-bar" aria-label="Video">
        {(
          [
            ['show', ['both', 'player', 'timeline']],
            ['size', SIZES],
            ['zoom', ZOOMS.map(String)],
          ] as const
        ).map(([key, values]) => (
          <label key={key}>
            {key}
            <select
              value={state[key]}
              onChange={(event) => setState({ ...state, [key]: event.target.value })}
            >
              {values.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        ))}
      </form>
      <div className="video-shell">
        <DialogHost>
          <ShellFrame
            workspaceLabel="Harbour documentary"
            workspace={
              <div className="vw" data-show={state.show} onKeyDown={keys}>
                <WorkspacePath parts={['Harbour documentary', 'Episodes', 'Episode 1']} />
                {state.show === 'both' ? (
                  <WorkspaceSplit
                    kind="video"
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
                        caption={caption}
                        rate={rate}
                        rates={RATES}
                        muted={muted}
                        onPlaying={setPlaying}
                        onSeek={setTime}
                        onRate={setRate}
                        onMuted={setMuted}
                        loop={loop}
                        onLoop={range ? setLoop : undefined}
                        labels={{
                          player: 'Player',
                          play: 'Play',
                          pause: 'Pause',
                          position: 'Position',
                          speed: (times) => `Speed, ${times} times`,
                          soundOff: 'Sound off',
                          soundOn: 'Sound on',
                          loop: 'Loop In to Out',
                        }}
                      />
                    }
                    second={
                      <Timeline
                        label="Timeline"
                        fps={FPS}
                        snap={SNAP}
                        shortest={SHORTEST}
                        apart={APART}
                        tracks={tracks}
                        time={time}
                        duration={DURATION}
                        zoom={zoom}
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
                        chosen={chosen}
                        onChoose={setChosen}
                        onChangeMany={changeMany}
                        heights={heights}
                        onHeight={setHeight}
                        range={range}
                      />
                    }
                  />
                ) : state.show === 'player' ? (
                  <Player
                    media={<span className="vp-placeholder">{nowIn('v') ?? 'No picture'}</span>}
                    time={time}
                    duration={DURATION}
                    fps={FPS}
                    playing={playing}
                    caption={caption}
                    rate={rate}
                    rates={RATES}
                    muted={muted}
                    onPlaying={setPlaying}
                    onSeek={setTime}
                    onRate={setRate}
                    onMuted={setMuted}
                    loop={loop}
                    onLoop={range ? setLoop : undefined}
                    labels={{
                      player: 'Player',
                      play: 'Play',
                      pause: 'Pause',
                      position: 'Position',
                      speed: (times) => `Speed, ${times} times`,
                      soundOff: 'Sound off',
                      soundOn: 'Sound on',
                      loop: 'Loop In to Out',
                    }}
                  />
                ) : (
                  <Timeline
                    label="Timeline"
                    fps={FPS}
                    snap={SNAP}
                    shortest={SHORTEST}
                    apart={APART}
                    tracks={tracks}
                    time={time}
                    duration={DURATION}
                    zoom={zoom}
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
                    chosen={chosen}
                    onChoose={setChosen}
                    onChangeMany={changeMany}
                    heights={heights}
                    onHeight={setHeight}
                    range={range}
                  />
                )}
              </div>
            }
            rail={
              <RailFrame
                label="Navigation"
                home={{ label: 'Project', icon: 'topology-star-3', run: () => {}, current: false }}
                foot={[{ id: 'settings', label: 'Settings', icon: 'settings', run: () => {} }]}
              />
            }
            peek={
              <PeekFrame
                sections={sections}
                selectedId={pane.activeId ?? undefined}
                open={pane.expanded}
                progress={progress}
                navLabel="Sections"
                toolbarLabel="Actions"
                slots={slots}
                onEnter={pane.enter}
                onLeave={pane.iconLeave}
                chargingId={pane.chargingId}
                onSelect={pane.select}
              />
            }
            inspector={
              <InspectorFrame
                label="Line"
                resizeLabel="Inspector width"
                open={pane.expanded}
                contexts={{ [clip?.id ?? 'none']: parts }}
                contextId={clip?.id ?? 'none'}
                activeId={pane.activeId}
                focusRequest={pane.focusRequest}
                jumpRequest={pane.jumpRequest}
                size={size}
                onSize={setSize}
                onActive={(id) => pane.setActive(id)}
                onProgress={(id, value) => setProgress((now) => ({ ...now, [id]: value }))}
              />
            }
            inspected={pane.expanded}
            inspectorMode={pane.mode}
            inspectorSize={size}
            compositeRef={pane.composite}
            onCompositeLeave={pane.leave}
            peekIsEmpty={peekIsEmpty(sections.length, slots)}
            anchor={
              <AnchorBar
                label="Search"
                context="Lines"
                clearLabel="Clear"
                moreLabel="More"
                emptyLabel="No matches"
                providers={[]}
                open={search.open}
                inputRef={search.input}
                onOpenChange={search.onOpenChange}
                onChoose={() => true}
              />
            }
          />
        </DialogHost>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Video />
  </StrictMode>,
);
