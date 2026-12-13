import {
  Label,
  Slider as AriaSlider,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  Text,
} from 'react-aria-components';

export type SliderProps = {
  /** The name, shown above the track with the value in words (LUN-11.105). */
  label: string;
  /** A quiet line under the track that says what is wanted. */
  description?: string;
  value: number;
  /** Reported while the thumb moves. */
  onChange: (value: number) => void;
  /** Reported once, when the thumb is let go or a key step is done: the moment to save (LUN-11.105). */
  onChangeEnd?: (value: number) => void;
  minValue?: number;
  maxValue?: number;
  /** What an arrow key adds. Page Up and Page Down add a tenth of the range. */
  step?: number;
  /** How the number is written when `valueText` is not given. */
  formatOptions?: Intl.NumberFormatOptions;
  /** The value in words, such as "40 %" or "warm". The product supplies them; a screen reader reads them too. */
  valueText?: (value: number) => string;
  isInvalid?: boolean;
  'aria-describedby'?: string;
};

/**
 * A continuous value set by hand (LUN-11.105, LUN-11.1): the name and the value in words above a recessed track with one thumb. The
 * arrows move one step, Page Up and Page Down a tenth of the range, Home and End the ends; dragging is never the only way. In a
 * widget a drag that starts on it never moves the widget (LUN-11.72). Alpha: a part for a product to try (MD2).
 *
 * @alpha
 */
export function Slider(props: SliderProps) {
  const {
    label,
    description,
    value,
    onChange,
    onChangeEnd,
    minValue = 0,
    maxValue = 100,
    step = 1,
    formatOptions,
    valueText,
    isInvalid,
  } = props;
  return (
    <AriaSlider
      className="ui-slider"
      aria-describedby={props['aria-describedby']}
      value={value}
      onChange={onChange}
      onChangeEnd={onChangeEnd}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      formatOptions={formatOptions}
      data-invalid={isInvalid || undefined}
    >
      <div className="ui-slider-head">
        <Label className="ui-label">{label}</Label>
        <SliderOutput className="ui-slider-value">
          {({ state }) => valueText?.(state.values[0]!) ?? state.getThumbValueLabel(0)}
        </SliderOutput>
      </div>
      <SliderTrack className="ui-slider-track">
        <SliderThumb className="ui-slider-thumb" aria-valuetext={valueText?.(value)} />
      </SliderTrack>
      {description && (
        <Text slot="description" className="ui-description">
          {description}
        </Text>
      )}
    </AriaSlider>
  );
}
