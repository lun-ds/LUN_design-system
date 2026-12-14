import { useEffect, useId, useRef } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { SegmentedControl } from './SegmentedControl';
import { useMore } from './more';

/** One row of a choice: its name and the options side by side, with arrows where they do not all fit. */
export type AskChoice = {
  label: string;
  options: readonly { id: string; label: string; icon?: IconName }[];
  value: string;
  onChange: (id: string) => void;
  /** The arrows' names. */
  earlier: string;
  more: string;
};

function ChoiceStrip({ label, options, value, onChange, earlier, more }: AskChoice) {
  const box = useRef<HTMLDivElement>(null);
  const row = () => box.current!;
  const over = useMore(row, 1, options.length);
  // What is chosen stands in view when the row appears.
  useEffect(() => {
    const chosen = row().querySelector('[data-selected]')!.getBoundingClientRect();
    const seen = row().getBoundingClientRect();
    row().scrollLeft += chosen.left + chosen.width / 2 - seen.left - seen.width / 2;
  }, []);
  const step = (side: number) =>
    row().scrollBy({ left: side * row().clientWidth * 0.6, behavior: 'smooth' });
  return (
    <div className="ui-ask-strip">
      <span aria-hidden="true">{label}</span>
      <div
        className="ui-ask-strip-run"
        data-more-left={over.left || undefined}
        data-more-right={over.right || undefined}
      >
        <div ref={box} className="ui-ask-strip-row">
          <SegmentedControl label={label} options={options} value={value} onChange={onChange} />
        </div>
        {/* The arrow keys already walk the options, so the arrows are for the pointer. */}
        {over.left && (
          <IconButton
            className="ui-ask-earlier"
            icon="chevron-left"
            label={earlier}
            variant="text"
            excludeFromTabOrder
            onPress={() => step(-1)}
          />
        )}
        {over.right && (
          <IconButton
            className="ui-ask-later"
            icon="chevron-right"
            label={more}
            variant="text"
            excludeFromTabOrder
            onPress={() => step(1)}
          />
        )}
      </div>
    </div>
  );
}

/**
 * The line directly above the field of an asking `AskBar` (decision AK4): what goes with the question as chips, and how it is
 * answered. The one icon at its end opens the choices in the card, on a ground of its own, taking their room from the
 * conversation so that the card keeps its height; the first choice unfolds above the line, the second takes the place of the
 * chips while it is open. The line is one line high, whatever the number of chips.
 * @alpha
 */
export function AskContext({
  chips,
  chipsLabel,
  choices,
  tuneIcon,
  tuneLabel,
  open,
  onOpenChange,
  onField,
}: {
  chips: readonly {
    id: string;
    icon: IconName;
    label: string;
    removeLabel: string;
    onRemove: () => void;
  }[];
  chipsLabel: string;
  /** The first choice stands above the line, the second in the chips' place. */
  choices: readonly [AskChoice, AskChoice?];
  /** The icon of the one that is chosen now. */
  tuneIcon: IconName;
  tuneLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The pointer goes back to the field. */
  onField: () => void;
}) {
  const how = useId();
  const [first, second] = choices;
  return (
    <div
      className="ui-ask-tune"
      data-open={open || undefined}
      // A choice with the pointer goes back to the field; the arrow keys stay in their group.
      onClickCapture={(event) => {
        if (event.detail > 0) requestAnimationFrame(onField);
      }}
    >
      <div id={how} className="ui-ask-how" inert={!open}>
        <ChoiceStrip {...first} />
      </div>
      <div className="ui-ask-context">
        <div className="ui-ask-swap">
          <div inert={!open}>{second && <ChoiceStrip {...second} />}</div>
          <div className="ui-ask-refs" inert={open} role="group" aria-label={chipsLabel}>
            {chips.map((chip) => (
              <span key={chip.id} className="ui-ask-ref">
                <Icon name={chip.icon} />
                <span>{chip.label}</span>
                <AriaButton
                  aria-label={chip.removeLabel}
                  onPress={() => {
                    // The cross goes with its chip: the field takes the focus first.
                    onField();
                    chip.onRemove();
                  }}
                >
                  <Icon name="x" />
                </AriaButton>
              </span>
            ))}
          </div>
        </div>
        <IconButton
          icon={tuneIcon}
          label={tuneLabel}
          variant="text"
          aria-expanded={open}
          aria-controls={how}
          onPress={(event) => {
            onOpenChange(!open);
            // The keyboard goes into the choice it opened; the pointer stays with the field.
            if (!open && (event.pointerType === 'keyboard' || event.pointerType === 'virtual'))
              requestAnimationFrame(() =>
                document.getElementById(how)?.querySelector<HTMLElement>('input:checked')?.focus(),
              );
            else onField();
          }}
        />
      </div>
    </div>
  );
}
