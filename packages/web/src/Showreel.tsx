import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { initReel } from './reel';

export type ReelSlide = {
  title: string;
  src: string;
  kind?: 'image' | 'video';
  /** An image's description; a video's slide is named by its title. */
  alt?: string;
  poster?: string;
};

/**
 * The showreel on the contract `reel` (LUN-18.2): a large surface of pictures or videos that follow one another and begin again,
 * with a list of steps beside it that names them and takes you to one. It reads and steps without a script (the first slide shows,
 * a step shows its slide by `:target`); the small module `web.js` adds the automatic advance, which `initReel` also gives to
 * this component (LUN-18.3). Slide ids are `id-1`, `id-2` and so on.
 */
export function Showreel({
  id = 'reel',
  label,
  slides,
  interval = 6,
  pauseLabel,
  cap = true,
  enhance = true,
}: {
  id?: string;
  /** The name of the whole reel, for assistive technology. */
  label: string;
  slides: readonly ReelSlide[];
  /** Seconds a picture stays. A video stays until it has played. */
  interval?: number;
  /**
   * The word for the button that pauses and resumes the advance. Without it there is no button: only for silent moving pictures,
   * and the site then answers itself for a reader who needs the motion to stop (WCAG 2.2.2).
   */
  pauseLabel?: string;
  /** Stop growing at 1920 by 1200 px (default). `false` lets the reel fill any screen. */
  cap?: boolean;
  /** Run the automatic advance (default). The contract page switches it off to show the markup as a page without a script has it. */
  enhance?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => (enhance && root.current ? initReel(root.current) : undefined), [enhance]);
  return (
    <section
      className="lun-reel"
      id={id}
      ref={root}
      aria-roledescription="carousel"
      aria-label={label}
      data-lun-reel=""
      data-interval={interval}
      data-cap={cap ? undefined : 'none'}
    >
      <div className="lun-reel-view" aria-live="off">
        {slides.map((slide, index) => (
          <div
            key={slide.src}
            className="lun-reel-slide"
            id={`${id}-${index + 1}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${slide.title}, ${index + 1} of ${slides.length}`}
          >
            {slide.kind === 'video' ? (
              <video
                className="lun-reel-media"
                src={slide.src}
                poster={slide.poster}
                muted
                playsInline
                {...(index === 0 ? { autoPlay: true, loop: true } : { preload: 'none' })}
              />
            ) : (
              <img
                className="lun-reel-media"
                src={slide.src}
                alt={slide.alt ?? ''}
                loading="lazy"
              />
            )}
          </div>
        ))}
      </div>
      <div className="lun-reel-side">
        <ol className="lun-reel-steps">
          {slides.map((slide, index) => (
            <li key={slide.src}>
              <a
                className="lun-reel-step"
                href={`#${id}-${index + 1}`}
                aria-current={index === 0 ? 'true' : undefined}
              >
                <span className="lun-reel-number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {slide.title}
              </a>
            </li>
          ))}
        </ol>
        {pauseLabel ? (
          <button
            className="lun-reel-pause"
            type="button"
            hidden
            aria-pressed="false"
            aria-label={pauseLabel}
          >
            <Icon name="player-pause" />
            <Icon name="player-play" />
          </button>
        ) : null}
      </div>
    </section>
  );
}
