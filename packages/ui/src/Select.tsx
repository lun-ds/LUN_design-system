import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  Button as AriaButton,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectStateContext,
  SelectValue,
  Text,
} from 'react-aria-components';
import { Icon } from './Icon';
import { ScrollBar, useScrolled } from './ScrollBar';

type SelectBase = {
  label: string;
  choices: readonly { id: string; label: string }[];
  /** The select shows its name: in the empty box, and above it once a value is chosen (LUN-11.3). */
  showLabel?: boolean;
  /** `inside` and `above` look the same since 0.9: the name starts inside and moves above. `inside` shows the name. */
  labelPlacement?: 'above' | 'inside';
  /** Without a shown name: what the box reads while nothing is chosen, so a field can read "Add language". */
  placeholder?: string;
  /** A quiet line under the select that says what is wanted. */
  description?: string;
  /** In error the line is red until the system says it is solved; its message is the system's (LUN-11.81). */
  invalid?: boolean;
  /** The choice is being saved or checked: the working line runs. */
  pending?: boolean;
  'aria-describedby'?: string;
};

export type SelectProps = SelectBase &
  (
    | {
        selectionMode?: 'single';
        value: string;
        onChange: (id: string) => void;
        countText?: never;
      }
    | {
        selectionMode: 'multiple';
        value: readonly string[];
        onChange: (ids: string[]) => void;
        /** What the closed box says when the chosen names do not fit it, such as "6 languages": the words are the product's. */
        countText: (count: number) => string;
      }
  );

const MOST_ROWS = 5;
const FEWEST_ROWS = 3;
export type Place = { up: boolean; rows: number; box: number; density?: string };

/**
 * Where the open list goes (LUN-11.7): down, as many rows as fit, five at most. When not even three fit, or all there are, and there
 * is more room above, it goes up.
 */
export function placeOf(trigger: HTMLElement, choices: number): Place {
  const box = trigger.getBoundingClientRect();
  const row = box.height;
  // Beside the box itself a side holds the list's own 4 px and 4 px to the window's edge for the shadow.
  const rowsIn = (room: number) => Math.floor((room - 8) / row);
  const below = rowsIn(window.innerHeight - box.bottom);
  const above = rowsIn(box.top);
  const up = below < Math.min(FEWEST_ROWS, choices) && above > below;
  return {
    up,
    rows: Math.max(1, Math.min(MOST_ROWS, up ? above : below)),
    box: row,
    // The list is drawn outside the select's own part of the page, so it is told the select's size.
    density: trigger.closest<HTMLElement>('[data-density]')?.dataset.density,
  };
}

/** The chosen names while they fit the line, else how many there are. */
function Values({ names, countText }: { names: string[]; countText?: (count: number) => string }) {
  const whole = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    // Only several values are measured: one name is cut where it does not fit.
    const text = whole.current;
    if (text) setFits(text.offsetWidth <= text.parentElement!.clientWidth);
  });
  const all = names.join(', ');
  return (
    <span className="ui-select-value">
      {countText && (
        <span ref={whole} className="ui-select-measure" aria-hidden="true">
          {all}
        </span>
      )}
      {!countText || fits || names.length < 2 ? all : countText(names.length)}
    </span>
  );
}

/** The first row of the open list, where the box was: a press on it closes. For a pointer only; keys close with Escape. */
export function Head({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const state = useContext(SelectStateContext);
  return (
    <div
      className={`ui-field-box ui-select-head ${className}`}
      aria-hidden="true"
      onClick={() => state?.close()}
    >
      {children}
      <Icon name="chevron-up" />
    </div>
  );
}

export function Options({
  choices,
  multiple,
}: {
  choices: SelectBase['choices'];
  multiple: boolean;
}) {
  const { ref, scrolled, read } = useScrolled<HTMLDivElement>();
  return (
    <div className="ui-select-list">
      <ListBox ref={ref} className="ui-options" onScroll={read} escapeKeyBehavior="none">
        {choices.map((choice) => (
          <ListBoxItem
            key={choice.id}
            id={choice.id}
            textValue={choice.label}
            className="ui-option"
            data-several={multiple || undefined}
          >
            {({ isSelected }) => (
              <>
                <span>{choice.label}</span>
                {multiple ? (
                  <span className="ui-option-box">{isSelected && <Icon name="check" />}</span>
                ) : (
                  isSelected && <Icon name="check" />
                )}
              </>
            )}
          </ListBoxItem>
        ))}
      </ListBox>
      <ScrollBar target={ref} scrolled={scrolled} />
    </div>
  );
}

/**
 * One or several values out of a list (LUN chapter 11). Open, the field itself grows and holds the options (LUN-11.7). One choice
 * closes it; several keep it open. Typing a first letter jumps to its option.
 */
export function Select(props: SelectProps) {
  const {
    label,
    choices,
    showLabel = false,
    labelPlacement = 'above',
    placeholder,
    description,
    invalid = false,
    pending = false,
  } = props;
  const multiple = props.selectionMode === 'multiple';
  const ids: readonly string[] =
    props.selectionMode === 'multiple' ? props.value : props.value ? [props.value] : [];
  const chosen = choices.filter((choice) => ids.includes(choice.id));
  const names = chosen.map((choice) => choice.label);
  const shown = showLabel || labelPlacement === 'inside';
  const trigger = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const open = place !== null;
  useEffect(() => {
    if (!open) return;
    const again = () => setPlace(placeOf(trigger.current!, choices.length));
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [open, choices.length]);
  const value = names.length ? (
    <Values names={names} countText={props.countText} />
  ) : (
    // Without a choice a shown name stands in the box as the label itself; the open list repeats it where the box was.
    <span className="ui-select-value">{shown ? '' : placeholder}</span>
  );
  return (
    <AriaSelect<object, 'single' | 'multiple'>
      aria-label={shown ? undefined : label}
      aria-describedby={props['aria-describedby']}
      selectionMode={multiple ? 'multiple' : 'single'}
      value={multiple ? chosen.map((choice) => choice.id) : (chosen[0]?.id ?? null)}
      onChange={(next) => {
        if (props.selectionMode === 'multiple') {
          const keys = new Set((Array.isArray(next) ? next : []).map(String));
          props.onChange(choices.map((choice) => choice.id).filter((id) => keys.has(id)));
        } else if (next !== null && !Array.isArray(next)) props.onChange(String(next));
      }}
      onOpenChange={(next) => setPlace(next ? placeOf(trigger.current!, choices.length) : null)}
      placeholder=""
      isInvalid={invalid}
      validationBehavior="aria"
      className="ui-select"
      data-labelled={shown || undefined}
      data-up={(shown && names.length > 0) || undefined}
      data-pending={pending || undefined}
    >
      {shown && <Label className="ui-label">{label}</Label>}
      <AriaButton
        ref={trigger}
        className="ui-field-box ui-select-trigger"
        aria-busy={pending || undefined}
      >
        <SelectValue className="ui-select-slot">{() => value}</SelectValue>
        <Icon name="chevron-down" />
      </AriaButton>
      {description && (
        <Text slot="description" className="ui-description">
          {description}
        </Text>
      )}
      <Popover
        // `ui-popover` marks it as a layer of its part: the Inspector stays while a choice is made in it.
        className="ui-popover ui-select-popover"
        placement={place?.up ? 'top left' : 'bottom left'}
        offset={-(place?.box ?? 0)}
        shouldFlip={false}
        containerPadding={4}
        data-density={place?.density}
        style={{ '--ui-rows': place?.rows } as CSSProperties}
      >
        <Head>
          {names.length ? (
            <Values names={names} countText={props.countText} />
          ) : (
            <span className="ui-select-value ui-select-empty">
              {shown ? label : (placeholder ?? label)}
            </span>
          )}
        </Head>
        <Options choices={choices} multiple={multiple} />
      </Popover>
    </AriaSelect>
  );
}
