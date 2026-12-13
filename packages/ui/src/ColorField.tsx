import { useState, type KeyboardEvent } from 'react';
import {
  Button as AriaButton,
  ColorArea,
  ColorPicker,
  ColorSlider,
  ColorThumb,
  Dialog,
  DialogTrigger,
  Group,
  Input,
  Label,
  parseColor,
  Popover,
  SliderTrack,
  Text,
  TextField as AriaTextField,
  type Color,
} from 'react-aria-components';

export type ColorFieldProps = {
  /** The accessible name, and the name the field shows when `showLabel` is set (LUN-11.3). */
  label: string;
  /** A quiet line under the field that says what is wanted. */
  description?: string;
  showLabel?: boolean;
  /** The colour as text: `#RRGGBB`, or `#RRGGBBAA` where `alpha` is set. */
  value: string;
  onChange: (value: string) => void;
  /** The colour has a transparency: the text gains two digits and the picker a slider for them (LUN-11.104). */
  alpha?: boolean;
  /** The words of the picker. The product supplies them. */
  labels: {
    /** The name of the swatch that opens the picker. */
    open: string;
    /** The name of the area that sets saturation and brightness. */
    area: string;
    hue: string;
    /** Needed with `alpha`. */
    transparency?: string;
  };
  isInvalid?: boolean;
  autoFocus?: boolean;
  'aria-describedby'?: string;
};

const SHAPE = /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** The colour a text holds, or `null` where it holds none. */
function read(text: string, alpha: boolean): Color | null {
  const shape = text.trim();
  if (!SHAPE.test(shape) || (!alpha && shape.length === 9)) return null;
  try {
    return parseColor(shape);
  } catch {
    return null;
  }
}

/**
 * A colour chosen (LUN-11.104, LUN-11.1): the value as text in a recessed field with a swatch in front, and a picker that opens
 * from the swatch as a floating layer (LUN-12.4). The text says the colour, so the swatch never does alone (LUN-4.6). A text that is
 * no colour is taken back on leaving or Enter, and Escape takes back what was typed. Alpha: a part for a product to try (MD2).
 *
 * @alpha
 */
export function ColorField(props: ColorFieldProps) {
  const {
    label,
    description,
    showLabel = false,
    value,
    onChange,
    alpha = false,
    labels,
    isInvalid,
    autoFocus,
  } = props;
  const format = alpha ? 'hexa' : 'hex';
  const shown = (color: Color) => color.toString(format).toUpperCase();
  const colour = read(value, alpha) ?? parseColor('#000000');
  // What is typed, until it is taken: the field keeps it so that a half-written colour is not thrown out.
  const [draft, setDraft] = useState<string | null>(null);
  // The picker works in hue, saturation and brightness; a colour taken back from the text would lose the hue of a grey.
  const [hsb, setHsb] = useState(() => colour.toFormat('hsb'));
  const current = shown(hsb) === shown(colour) ? hsb : colour.toFormat('hsb');

  const take = () => {
    const next = draft === null ? null : read(draft, alpha);
    if (next && shown(next) !== shown(colour)) onChange(shown(next));
    setDraft(null);
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key === 'Enter') take();
    if (event.key === 'Escape' && draft !== null) {
      event.preventDefault();
      event.stopPropagation();
      setDraft(null);
    }
  };

  return (
    <AriaTextField
      className="ui-field"
      aria-label={showLabel ? undefined : label}
      aria-describedby={props['aria-describedby']}
      value={draft ?? shown(colour)}
      onChange={setDraft}
      isInvalid={isInvalid}
      autoFocus={autoFocus}
      validationBehavior="aria"
      data-labelled={showLabel || undefined}
      data-up={showLabel || undefined}
    >
      {showLabel ? <Label className="ui-label">{label}</Label> : null}
      <Group className="ui-field-box" onKeyDownCapture={keys}>
        <DialogTrigger>
          <AriaButton className="ui-swatch" aria-label={`${labels.open}: ${shown(colour)}`}>
            <i style={{ background: shown(colour).slice(0, 7) }} />
            {alpha && <i style={{ background: shown(colour) }} />}
          </AriaButton>
          <Popover className="ui-popover ui-color-popover" placement="bottom start" offset={4}>
            <Dialog className="ui-color-picker" aria-label={label}>
              <ColorPicker
                value={current}
                onChange={(next) => {
                  setHsb(next.toFormat('hsb'));
                  onChange(shown(next));
                }}
              >
                <ColorArea
                  className="ui-color-area"
                  aria-label={labels.area}
                  colorSpace="hsb"
                  xChannel="saturation"
                  yChannel="brightness"
                >
                  <ColorThumb className="ui-color-thumb" />
                </ColorArea>
                <ColorSlider
                  className="ui-color-slider"
                  colorSpace="hsb"
                  channel="hue"
                  aria-label={labels.hue}
                >
                  <SliderTrack className="ui-color-track">
                    <ColorThumb className="ui-color-thumb" />
                  </SliderTrack>
                </ColorSlider>
                {alpha && (
                  <ColorSlider
                    className="ui-color-slider"
                    colorSpace="hsb"
                    channel="alpha"
                    aria-label={labels.transparency}
                  >
                    <SliderTrack className="ui-color-track">
                      <ColorThumb className="ui-color-thumb" />
                    </SliderTrack>
                  </ColorSlider>
                )}
              </ColorPicker>
            </Dialog>
          </Popover>
        </DialogTrigger>
        <Input className="ui-input" onBlur={take} spellCheck={false} />
      </Group>
      {description && (
        <Text slot="description" className="ui-description">
          {description}
        </Text>
      )}
    </AriaTextField>
  );
}
