import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  Button as AriaButton,
  Popover,
  Select as AriaSelect,
  SelectValue,
  ToggleButton,
  Tooltip,
  TooltipTrigger,
} from 'react-aria-components';
import { tooltipDelay } from './duration';
import { Icon, type IconName } from './Icon';
import { Head, Options, placeOf, type Place } from './Select';
import type { CSSProperties, ReactNode } from 'react';

/*
 * What a field may carry besides its value (LUN-11.86): an icon in front, at the end a unit and at most one button. Shared by
 * TextField and NumberField; not exported from the package.
 */

/** An icon alone is named by a tooltip (chapter 11, Tooltip): the product says the word. */
function Named({ name, children }: { name: string; children: ReactNode }) {
  return (
    <TooltipTrigger delay={tooltipDelay()}>
      {children}
      <Tooltip className="ui-tooltip">{name}</Tooltip>
    </TooltipTrigger>
  );
}

/** The cross of a field that holds something. Escape clears from the keyboard, so the button is no stop of its own. */
export function ClearButton({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <Named name={label}>
      <AriaButton
        className="ui-field-end"
        aria-label={label}
        excludeFromTabOrder
        slot={null}
        onPress={onClear}
      >
        <Icon name="x" />
      </AriaButton>
    </Named>
  );
}

/** The eye of a password: pressed, the password shows, until it is pressed again. */
export function RevealButton({
  label,
  shown,
  onChange,
}: {
  label: string;
  shown: boolean;
  onChange: (shown: boolean) => void;
}) {
  return (
    <Named name={label}>
      <ToggleButton
        className="ui-field-end"
        aria-label={label}
        isSelected={shown}
        onChange={onChange}
      >
        <Icon name={shown ? 'eye-off' : 'eye'} />
      </ToggleButton>
    </Named>
  );
}

/** Minus or plus of a number field, in the slot React Aria gives it. */
export function StepButton({ slot, label }: { slot: 'increment' | 'decrement'; label: string }) {
  return (
    <Named name={label}>
      <AriaButton className="ui-field-end" slot={slot} aria-label={label}>
        <Icon name={slot === 'increment' ? 'plus' : 'minus'} />
      </AriaButton>
    </Named>
  );
}

export function FieldSign({ icon }: { icon: IconName }) {
  return <Icon name={icon} />;
}

/** The unit stands where typing never moves it; with a drag it also changes the number. */
export function Unit({ id, text, drag }: { id: string; text: string; drag?: object }) {
  return (
    <span id={id} className="ui-field-unit" {...drag}>
      {text}
    </span>
  );
}

/** Dragging sideways changes a number: a step every `TRAVEL` px, ten steps with Shift. The arrows of the field do the same. */
const TRAVEL = 4;
export function useScrub(
  value: number | null,
  change: (next: number) => void,
  { step, min, max }: { step: number; min?: number; max?: number },
) {
  const from = useRef<{ x: number; value: number } | null>(null);
  const within = (next: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next));
  return {
    'data-scrub': true,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      from.current = { x: event.clientX, value: value ?? 0 };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!from.current) return;
      const steps = Math.trunc((event.clientX - from.current.x) / TRAVEL);
      change(within(from.current.value + steps * step * (event.shiftKey ? 10 : 1)));
    },
    onPointerUp: () => (from.current = null),
    onPointerCancel: () => (from.current = null),
  };
}

/**
 * A unit to choose: one button at the end of the field, its list growing out of it as a Select's does (LUN-11.7). It is the one
 * button at the end, so a field with a choice of units has no cross and no minus or plus.
 */
export function UnitSelect({
  label,
  units,
  value,
  onChange,
}: {
  label: string;
  units: readonly string[];
  value: string;
  onChange: (unit: string) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const open = place !== null;
  useEffect(() => {
    if (!open) return;
    const again = () => setPlace(placeOf(trigger.current!, units.length));
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [open, units.length]);
  const choices = units.map((unit) => ({ id: unit, label: unit }));
  return (
    <AriaSelect<object, 'single'>
      aria-label={label}
      selectionMode="single"
      value={value}
      onChange={(next) => {
        if (next !== null && !Array.isArray(next)) onChange(String(next));
      }}
      onOpenChange={(next) => setPlace(next ? placeOf(trigger.current!, units.length) : null)}
      className="ui-unit"
    >
      <AriaButton ref={trigger} className="ui-field-end ui-unit-trigger">
        {/* The value is what React Aria names the button by, so that its visible text is in its name. */}
        <SelectValue>{() => value}</SelectValue>
        <Icon name="chevron-down" />
      </AriaButton>
      <Popover
        // `ui-popover` marks it as a layer of its part: the Inspector stays while a unit is chosen in it.
        className="ui-popover ui-select-popover ui-unit-popover"
        placement={place?.up ? 'top end' : 'bottom end'}
        offset={-(place?.box ?? 0)}
        shouldFlip={false}
        containerPadding={4}
        data-density={place?.density}
        style={{ '--ui-rows': place?.rows } as CSSProperties}
      >
        <Head className="ui-unit-head">
          <span>{value}</span>
        </Head>
        <Options choices={choices} multiple={false} />
      </Popover>
    </AriaSelect>
  );
}
