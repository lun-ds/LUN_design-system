import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { initVideo } from './video-transport';

export type VideoTrack = { src: string; srclang: string; label: string; isDefault?: boolean };

/**
 * A video on the contract `video` (LUN-18.2, LUN-18.11): the picture in its own shape, an optional caption below it. Without a
 * script it is the browser's own player (`controls`); the module `web.js`, which `initVideo` also gives to this component, takes the
 * native controls away and shows LUN's transport inside the picture (LUN-12.34): play, the time, the position, the length, the
 * captions where there are any, the sound and the full screen. No word is the component's own: the product gives `labels`.
 */
export function Video({
  src,
  poster,
  ratio = '16-9',
  caption,
  tracks = [],
  labels,
  enhance = true,
}: {
  src: string;
  poster?: string;
  ratio?: '4-5' | '1-1' | '3-2' | '16-9';
  /** Words under the picture. */
  caption?: string;
  /** Captions or subtitles; the picture's own words for a viewer who cannot hear. */
  tracks?: readonly VideoTrack[];
  labels: {
    /** The name of the transport. */
    controls: string;
    play: string;
    position: string;
    captions: string;
    sound: string;
    fullscreen: string;
  };
  /** Run the transport (default). The contract page switches it off to show the markup as a page without a script has it. */
  enhance?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => (enhance && root.current ? initVideo(root.current) : undefined), [enhance]);
  return (
    <figure className="lun-video" data-lun-video="" data-ratio={ratio} ref={root}>
      <div className="lun-video-picture">
        <video
          className="lun-video-media"
          src={src}
          poster={poster}
          controls
          preload="metadata"
          playsInline
        >
          {tracks.map((track) => (
            <track
              key={track.src}
              kind="captions"
              src={track.src}
              srcLang={track.srclang}
              label={track.label}
              default={track.isDefault}
            />
          ))}
        </video>
        <p className="lun-video-cue" hidden />
        <div className="lun-video-bar" role="group" aria-label={labels.controls} hidden>
          <button
            className="lun-video-play"
            type="button"
            aria-label={labels.play}
            aria-pressed="false"
          >
            <Icon name="player-play" />
            <Icon name="player-pause" />
          </button>
          <span className="lun-video-time">0:00</span>
          <div className="lun-video-position">
            <i className="lun-video-fill" aria-hidden="true" />
            <input
              className="lun-video-range"
              type="range"
              min="0"
              max="0"
              step="any"
              defaultValue="0"
              aria-label={labels.position}
            />
          </div>
          <span className="lun-video-length">0:00</span>
          {tracks.length ? (
            <button
              className="lun-video-captions"
              type="button"
              aria-label={labels.captions}
              aria-pressed="false"
            >
              <Icon name="badge-cc" />
            </button>
          ) : null}
          <button
            className="lun-video-sound"
            type="button"
            aria-label={labels.sound}
            aria-pressed="false"
          >
            <Icon name="volume" />
            <Icon name="volume-off" />
          </button>
          <button className="lun-video-full" type="button" aria-label={labels.fullscreen}>
            <Icon name="maximize" />
          </button>
        </div>
      </div>
      {caption ? <figcaption className="lun-video-caption">{caption}</figcaption> : null}
    </figure>
  );
}
