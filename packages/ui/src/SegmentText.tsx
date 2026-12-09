import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';

/** One part of a text that can be chosen: a sentence, a paragraph. The host splits the text; `lang` marks a part in another language. */
export type TextSegment = { id: string; text: string; lang?: string };
/** A word inside the chosen segment: where it starts and the word itself. */
export type ChosenWord = { index: number; word: string };

const words =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'word' })
    : null;
const wordAt = (text: string, at: number): ChosenWord | undefined => {
  const hit = words
    ? Array.from(words.segment(text)).find(
        ({ index, segment, isWordLike }) =>
          isWordLike && at >= index && at < index + segment.length,
      )
    : undefined;
  return hit && { index: hit.index, word: hit.segment };
};

/**
 * Text that is chosen by its sentences (LUN-12.53): a part is shaded quietly under the pointer; a press chooses it, a second press on
 * the chosen part chooses the word under the pointer; a drag keeps the browser's own selection and chooses nothing. Each part is a
 * button for the keyboard: the chosen one (or the first) holds the tab stop, Enter or Space chooses, the arrows move between parts.
 * The host splits the text (`segments`), keeps the choice and says what it means.
 */
export function SegmentText({
  segments,
  selected,
  onSelect,
  onWord,
}: {
  segments: readonly TextSegment[];
  /** The chosen part, or null. */
  selected: string | null;
  onSelect: (id: string) => void;
  /** A second press chose this word of the chosen part. */
  onWord?: (id: string, word: ChosenWord) => void;
}) {
  const [word, setWord] = useState<{ id: string; at: ChosenWord } | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => setWord(null), [selected]);
  const press = (event: MouseEvent<HTMLElement>, segment: TextSegment) => {
    // A drag leaves the browser's selection: nothing is chosen.
    if (getSelection()?.toString().trim()) return;
    if (selected !== segment.id) return onSelect(segment.id);
    const hit = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    const element = event.currentTarget;
    if (!hit || !element.contains(hit.startContainer)) return;
    const before = document.createRange();
    before.selectNodeContents(element);
    before.setEnd(hit.startContainer, hit.startOffset);
    const chosen = wordAt(segment.text, before.toString().length);
    if (chosen) {
      setWord({ id: segment.id, at: chosen });
      onWord?.(segment.id, chosen);
    }
  };
  const move = (event: KeyboardEvent<HTMLElement>, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    root.current?.querySelectorAll<HTMLElement>('[data-segment]')[index + step]?.focus();
  };
  return (
    <span ref={root} className="ui-segment-text">
      {segments.map((segment, index) => {
        const current = selected === segment.id;
        const at = word?.id === segment.id ? word.at : null;
        return (
          <span key={segment.id}>
            <span
              className="ui-sentence"
              role="button"
              tabIndex={current || (selected === null && index === 0) ? 0 : -1}
              aria-pressed={current}
              data-segment={segment.id}
              lang={segment.lang}
              onClick={(event) => press(event, segment)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(segment.id);
                } else move(event, index);
              }}
            >
              {at ? (
                <>
                  {segment.text.slice(0, at.index)}
                  <span className="ui-word">{at.word}</span>
                  {segment.text.slice(at.index + at.word.length)}
                </>
              ) : (
                segment.text
              )}
            </span>
            {index < segments.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </span>
  );
}
