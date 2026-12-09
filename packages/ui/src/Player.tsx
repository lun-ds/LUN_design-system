import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Button, IconButton } from './Button';

/** How long the bar inside the picture stays after the last pointer, key or focus while the Player plays (PI4). */
const HIDE_AFTER = 3000;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** h:mm:ss.ff, the frames last. */
function timecode(seconds: number, fps: number) {
  const frames = Math.round(seconds * fps);
  const two = (value: number) => String(value).padStart(2, '0');
  const whole = Math.floor(frames / fps);
  return `${Math.floor(whole / 3600)}:${two(Math.floor(whole / 60) % 60)}:${two(whole % 60)}.${two(frames % fps)}`;
}

/**
 * The Player (LUN-12.34, VW1): the picture at 16:9 with the caption of the moment, and one transport line below it: play, the time, the
 * position, the length, the speed and sound off. It knows a time and a length and nothing of tracks. `media` is the product's video or a
 * placeholder; the Player keeps it at 16:9 on the card radius and draws the caption over it. Play is never Volcano: it commits nothing.
 * The position is a slider: the arrows move it by 5 s, Shift by one frame.
 * PI1: `controls="inside"` puts the transport in a card inside the picture's lower edge, shown while paused and for 3 s after the
 * pointer, a key or focus while it plays, faded in `--dur-panel`; hidden it stays focusable and focus brings it back.
 */
export function Player({
  media,
  aspect = 16 / 9,
  time,
  duration,
  fps,
  playing,
  rate,
  rates = [1, 1.5, 2, 0.5],
  muted,
  caption,
  onPlaying,
  onSeek,
  onRate,
  onMuted,
  loop = false,
  onLoop,
  controls = 'below',
  controlsShown,
  labels,
}: {
  media: ReactNode;
  /** Width over height of the picture, the media's own; 16:9 when none is given (LUN-12.34). */
  aspect?: number;
  time: number;
  duration: number;
  fps: number;
  playing: boolean;
  rate: number;
  /** The speeds a press on the speed goes through, in this order. */
  rates?: readonly number[];
  muted: boolean;
  /** The text of the moment, drawn in the picture's lower tenth. */
  caption?: string;
  onPlaying: (playing: boolean) => void;
  onSeek: (time: number) => void;
  onRate: (rate: number) => void;
  onMuted: (muted: boolean) => void;
  /** VW10: the In/Out range repeats. With `onLoop` the transport line has a toggle for it; the product seeks back to In. */
  loop?: boolean;
  onLoop?: (loop: boolean) => void;
  /** PI1: where the transport stands: `below` the picture (default) or `inside` it, over its lower edge. */
  controls?: 'below' | 'inside';
  /** PI4: with `inside`, whether the bar is shown. Without it the Player shows it while paused and for 3 s after use while it plays. */
  controlsShown?: boolean;
  labels: {
    player: string;
    play: string;
    pause: string;
    position: string;
    speed: (rate: number) => string;
    soundOff: string;
    soundOn: string;
    /** The loop toggle's name, needed with `onLoop`. */
    loop?: string;
  };
}) {
  const seek = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onSeek(clamp(((event.clientX - rect.left) / rect.width) * duration, 0, duration));
  };
  const inside = controls === 'inside';
  const [awake, setAwake] = useState(true);
  const rest = useRef<number | undefined>(undefined);
  const wake = () => {
    if (!inside || !playing) return;
    setAwake(true);
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setAwake(false), HIDE_AFTER);
  };
  useEffect(() => {
    window.clearTimeout(rest.current);
    if (!playing) setAwake(true);
    else wake();
    return () => window.clearTimeout(rest.current);
  }, [playing, inside]);
  const transport = (
    <>
      <IconButton
        icon={playing ? 'player-pause' : 'player-play'}
        label={playing ? labels.pause : labels.play}
        variant="text"
        onPress={() => onPlaying(!playing)}
      />
      <output className="ui-player-time">{timecode(time, fps)}</output>
      <div
        className="ui-player-position"
        role="slider"
        tabIndex={0}
        aria-label={labels.position}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(time)}
        aria-valuetext={timecode(time, fps)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          seek(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) seek(event);
        }}
        onKeyDown={(event) => {
          const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (!step) return;
          event.preventDefault();
          event.stopPropagation();
          onSeek(clamp(time + step * (event.shiftKey ? 1 / fps : 5), 0, duration));
        }}
      >
        <i style={{ width: `${(time / duration) * 100}%` }} />
      </div>
      <span className="ui-player-time ui-player-length">{timecode(duration, fps)}</span>
      <Button
        variant="text"
        aria-label={labels.speed(rate)}
        onPress={() => onRate(rates[(rates.indexOf(rate) + 1) % rates.length]!)}
      >
        {rate}×
      </Button>
      {onLoop && (
        <IconButton
          icon="repeat"
          label={labels.loop ?? 'Loop'}
          variant="text"
          aria-pressed={loop}
          className={loop ? 'ui-player-on' : ''}
          onPress={() => onLoop(!loop)}
        />
      )}
      <IconButton
        icon="volume-off"
        label={muted ? labels.soundOn : labels.soundOff}
        variant="text"
        aria-pressed={muted}
        className={muted ? 'ui-player-on' : ''}
        onPress={() => onMuted(!muted)}
      />
    </>
  );
  return (
    <section
      className="ui-player"
      aria-label={labels.player}
      data-controls={controls}
      onPointerMove={inside ? wake : undefined}
      onKeyDown={inside ? wake : undefined}
    >
      <div className="ui-player-frame">
        <div
          className="ui-player-picture"
          style={{ '--player-aspect': aspect } as CSSProperties}
          onClick={() => onPlaying(!playing)}
        >
          {media}
          {caption && <p className="ui-player-caption">{caption}</p>}
          {inside && (
            <div
              className="ui-player-bar"
              data-shown={controlsShown ?? (!playing || awake)}
              onClick={(event) => event.stopPropagation()}
              onFocus={wake}
            >
              {transport}
            </div>
          )}
        </div>
      </div>
      {!inside && <div className="ui-player-transport">{transport}</div>}
    </section>
  );
}
