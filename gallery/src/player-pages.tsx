import { useState } from 'react';
import { Player, useMediaKeys } from '../../packages/ui/src';

// the gallery's `Player` page. The picture is a placeholder; the time is the page's own state, no media is loaded.
const labels = {
  player: 'Player',
  play: 'Play',
  pause: 'Pause',
  position: 'Position',
  speed: (rate: number) => `Speed, ${rate} times`,
  soundOff: 'Sound off',
  soundOn: 'Sound on',
};
const STARTS = [0, 12, 30, 52] as const;

export function PlayerDemo({
  start = 13.4,
  playing: playingFirst = false,
  muted: mutedFirst = false,
  caption,
  keys = false,
  controls = 'below',
}: {
  start?: number;
  playing?: boolean;
  muted?: boolean;
  caption?: string;
  keys?: boolean;
  controls?: 'below' | 'inside';
}) {
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(playingFirst);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(mutedFirst);
  const [made, setMade] = useState<string[]>([]);
  const handle = useMediaKeys({
    time,
    duration: 64,
    fps: 25,
    playing,
    onPlaying: setPlaying,
    onSeek: setTime,
    starts: STARTS,
    onAdd: () => setMade((now) => [...now, 'add']),
    onSplit: () => setMade((now) => [...now, 'split']),
    onRemove: () => setMade((now) => [...now, 'remove']),
  });
  return (
    <div
      className="player-demo"
      style={{ height: 320, display: 'flex', flexDirection: 'column' }}
      onKeyDown={keys ? handle : undefined}
      role={keys ? 'group' : undefined}
      tabIndex={keys ? 0 : undefined}
      aria-label={keys ? 'Media keys' : undefined}
    >
      <Player
        media={<span className="player-demo-picture">Picture</span>}
        time={time}
        duration={64}
        fps={25}
        playing={playing}
        rate={rate}
        muted={muted}
        caption={caption}
        controls={controls}
        onPlaying={setPlaying}
        onSeek={setTime}
        onRate={setRate}
        onMuted={setMuted}
        labels={labels}
      />
      {keys && <output className="player-demo-made">{made.join(',')}</output>}
    </div>
  );
}
