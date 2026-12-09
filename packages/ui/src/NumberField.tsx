import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Group, Input, Label, NumberField as AriaNumberField, Text } from 'react-aria-components';
import { ClearButton, FieldSign, StepButton, Unit, UnitSelect, useScrub } from './FieldEnds';
import type { IconName } from './Icon';

type Common = {
  /** The accessible name, and the name the field shows when `showLabel` is set (LUN-11.3). */
  label: string;
  /** A quiet line under the field that says what is wanted. */
  description?: string;
  showLabel?: boolean;
  /** The number, or `null` while the field is empty. */
  value: number | null;
  onChange: (value: number | null) => void;
  minValue?: number;
  maxValue?: number;
  /** What an arrow key adds; Shift adds ten steps. Dragging adds one per 4 px. */
  step?: number;
  /** How the number is written. Without grouping unless asked: a size is "1280", not "1,280". */
  formatOptions?: Intl.NumberFormatOptions;
  icon?: IconName;
  /** The word for the cross that clears the field (LUN-11.86). */
  clearLabel?: string;
  /** The words for minus and plus at the end, for touch. They are the one button at the end: no unit to choose, no cross. */
  stepLabels?: { decrease: string; increase: string };
  /** Dragging the name, or a fixed unit, sideways changes the number. The arrows do the same without a pointer. */
  scrub?: boolean;
  isInvalid?: boolean;
  /** The value is being saved or checked: the working line runs in its line lane. */
  isPending?: boolean;
  isRequired?: boolean;
  autoFocus?: boolean;
  'aria-describedby'?: string;
};

export type NumberFieldProps = Common &
  (
    | { units?: undefined; unit?: string }
    | {
        /** The units to choose from: the unit becomes one button at the end, its list growing out of it. */
        units: readonly string[];
        unit: string;
        onUnitChange: (unit: string) => void;
        /** The word that names the choice of units for a screen reader, such as "Unit". */
        unitLabel: string;
      }
  );

/**
 * A number typed in, stepped with the arrows or dragged (LUN-11.87). It holds a least and a most: a typed value is taken on leaving
 * or Enter and is set to the nearest limit. The mouse wheel changes nothing. Converting between units is the product's.
 */
export function NumberField(props: NumberFieldProps) {
  const {
    label,
    description,
    showLabel = false,
    value,
    onChange,
    minValue,
    maxValue,
    step = 1,
    formatOptions = { useGrouping: false },
    icon,
    clearLabel,
    stepLabels,
    scrub = false,
    isInvalid,
    isPending = false,
    isRequired,
    autoFocus,
  } = props;
  const choosing = props.units !== undefined;
  const unit = props.unit;
  const input = useRef<HTMLInputElement>(null);
  const unitId = useId();
  // The number is taken on leaving or Enter, so the name has to make room with the first digit.
  const [held, setHeld] = useState(false);
  const filled = value !== null;
  const clearable = Boolean(clearLabel) && filled && !choosing && !stepLabels;
  const ends = Boolean(unit) || clearable || Boolean(stepLabels);
  const within = (next: number) =>
    Math.min(maxValue ?? Infinity, Math.max(minValue ?? -Infinity, next));
  const drag = useScrub(value, onChange, { step, min: minValue, max: maxValue });

  const clear = () => {
    onChange(null);
    setHeld(true);
    input.current?.focus();
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    // A press in a layer that stands apart (the list of units) is not the field's.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (event.key === 'Escape' && clearable) {
      event.preventDefault();
      event.stopPropagation();
      clear();
    }
    if (event.shiftKey && /^Arrow(Up|Down)$/.test(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      onChange(within((value ?? 0) + (event.key === 'ArrowUp' ? 10 : -10) * step));
    }
  };

  return (
    <AriaNumberField
      className="ui-field"
      aria-label={showLabel ? undefined : label}
      aria-describedby={
        [props['aria-describedby'], unit && !choosing ? unitId : undefined]
          .filter(Boolean)
          .join(' ') || undefined
      }
      value={value ?? NaN}
      onChange={(next) => onChange(Number.isNaN(next) ? null : next)}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      formatOptions={formatOptions}
      isWheelDisabled
      isInvalid={isInvalid}
      isRequired={isRequired}
      autoFocus={autoFocus}
      validationBehavior="aria"
      data-labelled={showLabel || undefined}
      data-up={(showLabel && (filled || held)) || undefined}
      data-pending={isPending || undefined}
      data-icon={icon || undefined}
      data-ends={ends || choosing || undefined}
      aria-busy={isPending || undefined}
      onBlur={() => {
        if (!filled) setHeld(false);
      }}
    >
      {showLabel ? (
        <Label className="ui-label" {...(scrub ? drag : {})}>
          {label}
        </Label>
      ) : null}
      <Group className="ui-field-box" onKeyDownCapture={keys}>
        {icon && <FieldSign icon={icon} />}
        <Input
          ref={input}
          className="ui-input"
          placeholder={showLabel ? undefined : label}
          onInput={() => setHeld(true)}
        />
        {choosing ? (
          <UnitSelect
            label={props.unitLabel}
            units={props.units}
            value={props.unit}
            onChange={props.onUnitChange}
          />
        ) : (
          unit && <Unit id={unitId} text={unit} drag={scrub ? drag : undefined} />
        )}
        {clearable && <ClearButton label={clearLabel!} onClear={clear} />}
        {stepLabels && (
          <>
            <StepButton slot="decrement" label={stepLabels.decrease} />
            <StepButton slot="increment" label={stepLabels.increase} />
          </>
        )}
      </Group>
      {description && (
        <Text slot="description" className="ui-description">
          {description}
        </Text>
      )}
    </AriaNumberField>
  );
}
