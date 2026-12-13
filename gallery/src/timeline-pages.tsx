import { useState } from 'react';
import { Timeline, type TimelineClip, type TimelineTrack } from '../../packages/ui/src';

// the gallery's `Timeline` page. The tracks are the page's own state; the waves come from made-up peaks.
const peaks = (clip: TimelineClip): TimelineClip => ({
  ...clip,
  peaks: Array.from({ length: Math.round(((clip.end - clip.start) * 40) / 3) }, (_, index) => {
    const t = index / 9 + clip.start * 4;
    return (
      0.12 + 0.8 * Math.abs(Math.sin(t) * Math.sin(t * 0.37 + 1) * Math.cos(t * 2.3 + index * 0.7))
    );
  }),
});
const clips = (id: string, parts: readonly [number, number, string, string?][]) =>
  parts.map(([start, end, text, finding], index) => ({
    id: `${id}${index}`,
    start,
    end,
    text,
    finding,
  }));

const TRACKS: readonly TimelineTrack[] = [
  {
    id: 'v',
    name: 'Picture',
    kind: 'video',
    clips: clips('v', [
      [0, 12.4, 'Harbour, wide'],
      [12.4, 23, 'Cranes'],
      [23, 29.5, 'Ada at the quay'],
      [30.5, 44, 'Ships coming in'],
    ]),
  },
  {
    id: 'a',
    name: 'Sound',
    note: 'Original',
    kind: 'audio',
    clips: clips('a', [
      [0, 29.5, 'Harbour, morning'],
      [30.5, 44, 'Harbour, noon'],
    ]).map(peaks),
  },
  {
    id: 'de',
    name: 'German',
    kind: 'text',
    clips: clips('de', [
      [1.3, 4.8, 'Wir kamen vor Sonnenaufgang am Hafen an.'],
      [5.3, 8.1, 'Die Kräne bewegten sich schon.'],
      [9.5, 12.3, 'Eine Weile sagte niemand etwas.'],
      [
        13.1,
        19.2,
        'Dann lief das erste Schiff ein, langsamer als erwartet.',
        'Longer than two lines',
      ],
    ]),
  },
];

/** A recorded take: two valves that are on in stretches, and the speed of a fan as a curve a person can edit. */
const TAKE: readonly TimelineTrack[] = [
  {
    id: 'valve1',
    name: 'Valve 1',
    kind: 'state',
    clips: clips('s', [
      [1, 4.5, 'open'],
      [8, 9.5, 'open'],
      [14, 20, 'open'],
    ]),
  },
  {
    id: 'valve2',
    name: 'Valve 2',
    kind: 'state',
    clips: clips('t', [
      [3, 12, 'open'],
      [16, 18, 'open'],
    ]),
  },
  {
    id: 'fan',
    name: 'Fan speed',
    kind: 'value',
    clips: [
      {
        id: 'fan0',
        start: 0,
        end: 22,
        text: 'Speed',
        points: [
          { at: 0, value: 0.1 },
          { at: 4, value: 0.8 },
          { at: 9, value: 0.35 },
          { at: 15, value: 0.9 },
          { at: 22, value: 0.2 },
        ],
      },
    ],
  },
];

/** Many clips: a two-hour file with 10,000 lines of words, to show that only the clips in view are drawn. */
const MANY: readonly TimelineTrack[] = [
  {
    id: 'many',
    name: 'Words',
    note: '10,000 lines',
    kind: 'text',
    clips: Array.from({ length: 10000 }, (_, index) => ({
      id: `m${index}`,
      start: index * 0.72,
      end: index * 0.72 + 0.6,
      text: `Line ${index + 1}`,
    })),
  },
];

export function TimelineDemo({
  many = false,
  take = false,
  zoom = 100,
}: {
  many?: boolean;
  take?: boolean;
  zoom?: number;
}) {
  const [tracks, setTracks] = useState(many ? MANY : take ? TAKE : TRACKS);
  const [time, setTime] = useState(13.4);
  const [active, setActive] = useState(many ? 'many' : take ? 'fan' : 'de');
  const [selected, setSelected] = useState<string | null>(many || take ? null : 'de3');
  return (
    <div className="timeline-demo" style={{ height: many ? 160 : 360, display: 'flex' }}>
      <Timeline
        label={many ? 'Timeline with 10,000 lines' : take ? 'Timeline of a take' : 'Timeline'}
        tracks={tracks}
        time={time}
        duration={many ? 7200 : take ? 24 : 64}
        zoom={zoom}
        fps={25}
        activeTrack={active}
        selected={selected}
        follow={false}
        onSeek={setTime}
        onSelect={(track, clip) => {
          setActive(track);
          setSelected(clip);
        }}
        onChange={(track, clip) =>
          setTracks((all) =>
            all.map((entry) =>
              entry.id === track
                ? { ...entry, clips: entry.clips.map((old) => (old.id === clip.id ? clip : old)) }
                : entry,
            ),
          )
        }
        onPoints={(track, clip, points) =>
          setTracks((all) =>
            all.map((entry) =>
              entry.id === track
                ? {
                    ...entry,
                    clips: entry.clips.map((old) => (old.id === clip ? { ...old, points } : old)),
                  }
                : entry,
            ),
          )
        }
        onAdd={(track, at) =>
          setTracks((all) =>
            all.map((entry) =>
              entry.id === track
                ? {
                    ...entry,
                    clips: [
                      ...entry.clips,
                      {
                        id: `${track}-new${entry.clips.length}`,
                        start: at,
                        end: at + 2,
                        text: 'New',
                      },
                    ],
                  }
                : entry,
            ),
          )
        }
      />
    </div>
  );
}
