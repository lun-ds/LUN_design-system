import type { Block } from './lab-paper';
import { escapeText } from './lab-paper';

const SAMPLE = [
  [
    'Harbor field notes',
    [
      'The morning watch begins on the east quay. Dr. Weber meets the crew beside the old signal house before the harbor opens. The quay stays open to foot traffic until the first ferry arrives.',
      'Secure the mooring line before the crew steps onto the quay. Set a second line when the wind comes across the basin, and keep the gangway clear while the lines are under tension. Check the tide board before moving the fenders.',
      'The lookout records the time in the field log. If the harbor signal changes during boarding, wait for the keeper to give a new instruction. Keep a clear path to the ladder on the south side.',
    ],
  ],
  [
    'Inspection',
    [
      'Check the mooring line and record any visible wear. Look for salt deposits where the line passes through the fairlead, and note whether the surface is rough or polished. Photograph any frayed section before cleaning it.',
      'Record the water level at the start and end of the watch. If the readings disagree, check both instruments against the fixed scale on the wall. Share the result with the next crew. Record the 12-minute check in {logbook}.',
      'At low tide, look beneath the landing for loose fasteners. Note the closest marker so the repair team can find the same place. Leave the ladder clear when the inspection is complete.',
    ],
  ],
  [
    'Departure',
    [
      'Release the mooring line after the harbor signal clears. Keep the line on deck until the stern passes the end of the quay. Leave the fenders in place until the boat is clear of the harbor wall.',
      'Check that the field log contains the departure time and the name of the person on watch. If work remains, leave a short note beside the relevant entry. The next crew can then find it on arrival.',
    ],
  ],
] as const;

export const INITIAL: Block[] = SAMPLE.flatMap(([heading, paragraphs], index) => [
  ...(index ? [{ id: `break-${index}`, tag: 'break' as const, html: '' }] : []),
  { id: `heading-${index}`, tag: 'h2', html: escapeText(heading) },
  ...paragraphs.map((text, row) => ({
    id: `paragraph-${index}-${row}`,
    tag: 'p' as const,
    html: escapeText(text),
  })),
]);

const sentenceSegmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const wordSegmenter = new Intl.Segmenter('en', { granularity: 'word' });

export function sentences(text: string) {
  const result: string[] = [];
  for (const { segment } of sentenceSegmenter.segment(text)) {
    const previous = result.at(-1);
    if (previous && /\b(?:Dr|Mr|Mrs|Ms)\.\s*$/i.test(previous))
      result[result.length - 1] += segment;
    else result.push(segment);
  }
  return result;
}

export function wordAt(text: string, at: number) {
  return Array.from(wordSegmenter.segment(text)).find(
    ({ index, segment, isWordLike }) => isWordLike && at >= index && at < index + segment.length,
  );
}
