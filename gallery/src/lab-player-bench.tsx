import { useState } from 'react';
import { Player } from '@lun-ds/ui';
import { Choice } from './lab-bench';

/*
 * The Player with its transport inside the picture (owner, 2026-12-06: PI1 to PI6), approved and in the package as
 * `controls="inside"`. The bench shows it against a scene with light and dark areas, as a video has.
 */

const labels = {
  player: 'Player',
  play: 'Play',
  pause: 'Pause',
  position: 'Position',
  speed: (rate: number) => `Speed, ${rate} times`,
  soundOff: 'Sound off',
  soundOn: 'Sound on',
};
const DURATION = 64;
const FPS = 25;

const PLACES = [
  ['below', 'Below'],
  ['inside', 'Inside'],
] as const;

export function PlayerBench() {
  const [place, setPlace] = useState('inside');
  const [time, setTime] = useState(13.4);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Player, controls inside
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Player">
              <Choice label="Controls" options={PLACES} value={place} onChange={setPlace} />
            </div>
          </div>
          <p>
            Press play, then leave the picture still: the bar goes after 3 s. Point at the picture,
            press a key or tab into it and it comes back. The size is in the Lab’s header.
          </p>
        </div>
      </div>
      <div className="lab-ov-stage lab-pi-stage">
        <h1 className="ui-visually-hidden">Player</h1>
        <div className="lab-pi">
          <Player
            media={<span className="lab-pi-scene" aria-hidden />}
            controls={place as 'below' | 'inside'}
            caption="Wir kamen vor Sonnenaufgang am Hafen an."
            time={time}
            duration={DURATION}
            fps={FPS}
            playing={playing}
            rate={rate}
            muted={muted}
            onPlaying={setPlaying}
            onSeek={setTime}
            onRate={setRate}
            onMuted={setMuted}
            labels={labels}
          />
        </div>
      </div>
    </div>
  );
}
