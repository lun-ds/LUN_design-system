import type { TimelineClip, TimelineTrack } from '../../packages/ui/src';

/** The sample: an episode with picture, sound, music and subtitles in three languages. Shared by video.html and the Lab. */
export const FPS = 25;
export const DURATION = 64;
export const SNAP = 0.1;
export const SHORTEST = 0.5;
export const APART = 0.04;
const PER_SECOND = 40; // Pixels per second at 100 %.
export const ZOOMS = [50, 75, 100, 150, 200, 300, 400];
export const RATES = [1, 1.5, 2, 0.5];

export type Clip = TimelineClip;
export type Track = TimelineTrack;

export const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));
export const snap = (value: number) => Math.round(value / SNAP) * SNAP;
/** h:mm:ss.ff, the frames last. */
export function timecode(seconds: number) {
  const frames = Math.round(seconds * FPS);
  const two = (value: number) => String(value).padStart(2, '0');
  const whole = Math.floor(frames / FPS);
  return `${Math.floor(whole / 3600)}:${two(Math.floor(whole / 60) % 60)}:${two(whole % 60)}.${two(frames % FPS)}`;
}

const LINES: readonly [number, number, string, string, string][] = [
  [
    1.2,
    4.6,
    'We arrived at the harbour before sunrise.',
    'Wir kamen vor Sonnenaufgang am Hafen an.',
    "Nous sommes arrivés au port avant l'aube.",
  ],
  [
    5.2,
    7.9,
    'The cranes were already moving.',
    'Die Kräne bewegten sich schon.',
    'Les grues bougeaient déjà.',
  ],
  [
    9.4,
    12.1,
    'Nobody spoke for a while.',
    'Eine Weile sagte niemand etwas.',
    'Personne ne parla pendant un moment.',
  ],
  [
    13,
    17.8,
    'Then the first ship came in, slower than anyone had expected.',
    'Dann lief das erste Schiff ein, langsamer als erwartet.',
    'Puis le premier navire entra.',
  ],
  [
    19.5,
    22.4,
    'Ada counted the containers.',
    'Ada zählte die Container.',
    'Ada compta les conteneurs.',
  ],
  [24, 27.5, 'Forty-two, she said.', 'Zweiundvierzig, sagte sie.', 'Quarante-deux, dit-elle.'],
  [
    30.2,
    34.8,
    'By noon the quay was full.',
    'Am Mittag war der Kai voll.',
    'À midi, le quai était plein.',
  ],
  [
    37,
    41.3,
    'We stayed until the light changed.',
    'Wir blieben, bis das Licht sich änderte.',
    'Nous sommes restés.',
  ],
];
const span = (id: string, parts: readonly [number, number, string][]): Clip[] =>
  parts.map(([start, end, text], index) => ({ id: `${id}${index}`, start, end, text }));
/** A still wave made from the clip's own numbers, so that it looks the same on every load: the product gives real peaks. */
const peaks = (clip: Clip): Clip => ({
  ...clip,
  peaks: Array.from(
    { length: Math.round(((clip.end - clip.start) * PER_SECOND) / 3) },
    (_, index) => {
      const t = index / 9 + clip.start * 4;
      return (
        0.12 +
        0.8 * Math.abs(Math.sin(t) * Math.sin(t * 0.37 + 1) * Math.cos(t * 2.3 + index * 0.7))
      );
    },
  ),
});
export const TRACKS: readonly Track[] = [
  {
    id: 'v',
    name: 'Picture',
    kind: 'video',
    clips: span('v', [
      [0, 12.4, 'Harbour, wide'],
      [12.4, 23, 'Cranes'],
      [23, 29.5, 'Ada at the quay'],
      [30.5, 44, 'Ships coming in'],
      [44, 58, 'Evening light'],
    ]),
  },
  {
    id: 'a',
    name: 'Sound',
    note: 'Original',
    kind: 'audio',
    clips: span('a', [
      [0, 29.5, 'Harbour, morning'],
      [30.5, 58, 'Harbour, noon'],
    ]).map(peaks),
  },
  { id: 'm', name: 'Music', kind: 'audio', clips: span('m', [[8, 40, 'Tide, slow']]).map(peaks) },
  {
    id: 'en',
    name: 'English',
    note: 'Source',
    kind: 'text',
    clips: LINES.map(([start, end, text], index) => ({ id: `en${index}`, start, end, text })),
  },
  {
    id: 'de',
    name: 'German',
    kind: 'text',
    clips: LINES.map(([start, end, , text], index) => ({
      id: `de${index}`,
      start: start + 0.1,
      end: end + (index === 3 ? 1.4 : 0.2),
      text,
      finding: index === 3 ? 'Longer than two lines' : undefined,
    })),
  },
  {
    id: 'fr',
    name: 'French',
    kind: 'text',
    clips: LINES.slice(0, 5).map(([start, end, , , text], index) => ({
      id: `fr${index}`,
      start,
      end: end + 0.3,
      text,
    })),
  },
];
