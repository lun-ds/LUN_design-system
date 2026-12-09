import { useLayoutEffect, useRef, useState } from 'react';
import { TextArea } from 'react-aria-components';
import { ScrollBar, useScrolled } from './ScrollBar';

const MIN_LINES = 2;
const AUTO_LINES = 6;
const MAX_LINES = 16;
const within = (lines: number, max: number) => Math.min(max, Math.max(MIN_LINES, lines));

/**
 * The box of a multi-line field (LUN-11.82). It grows with its text from two lines to six. The grip sets another height, from two to
 * sixteen whole lines, by pointer or arrow keys; a double press on it, or Enter, lets the height follow the text again. What does
 * not fit scrolls, with the slim scrollbar.
 */
export function MultiLine({ gripLabel, placeholder }: { gripLabel: string; placeholder?: string }) {
  const { ref, scrolled, read } = useScrolled<HTMLTextAreaElement>();
  const [needed, setNeeded] = useState(MIN_LINES);
  const [chosen, setChosen] = useState<number | null>(null);
  const drag = useRef<{ y: number; lines: number; step: number } | null>(null);
  const lines = chosen ?? within(needed, AUTO_LINES);
  useLayoutEffect(() => {
    const area = ref.current;
    if (!area) return;
    const { height } = area.style;
    const top = area.scrollTop;
    area.style.height = '0px';
    const next = Math.round(area.scrollHeight / parseFloat(getComputedStyle(area).lineHeight));
    area.style.height = height;
    area.scrollTop = top;
    if (next) setNeeded(next);
  });
  return (
    <div className="ui-field-box" data-multiline>
      <TextArea
        ref={ref}
        className="ui-input ui-input-multiline"
        placeholder={placeholder}
        rows={MIN_LINES}
        onScroll={read}
        style={{ height: `calc(var(--control-line-height) * ${lines})` }}
      />
      <ScrollBar target={ref} scrolled={scrolled} />
      <span
        className="ui-grip"
        role="slider"
        tabIndex={0}
        aria-label={gripLabel}
        aria-orientation="vertical"
        aria-valuemin={MIN_LINES}
        aria-valuemax={MAX_LINES}
        aria-valuenow={lines}
        aria-keyshortcuts="Enter"
        onDoubleClick={() => setChosen(null)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            setChosen(null);
          }
          const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
          if (!by) return;
          event.preventDefault();
          setChosen(within(lines + by, MAX_LINES));
        }}
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          // One text line as it is on screen.
          const step = ref.current!.getBoundingClientRect().height / lines;
          drag.current = { y: event.clientY, lines, step };
        }}
        onPointerMove={(event) => {
          const from = drag.current;
          if (!from) return;
          const by = Math.round((event.clientY - from.y) / from.step);
          // A press that moves less than a line chooses no height of its own.
          if (by || chosen !== null) setChosen(within(from.lines + by, MAX_LINES));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        <svg viewBox="0 0 8 8" aria-hidden="true">
          <path d="M7 1 1 7M7 5 5 7" />
        </svg>
      </span>
    </div>
  );
}
