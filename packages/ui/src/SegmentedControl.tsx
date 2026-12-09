import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Radio, RadioGroup, Tooltip, TooltipTrigger } from 'react-aria-components';
import { Icon, type IconName } from './Icon';

export type Segment = { id: string; label: string; icon?: IconName };

/* The wait before a tooltip shows under a resting pointer, as React Aria's own. */
const REST_MS = 1500;

/**
 * An icon alone is named by a tooltip, as an icon button's is. React Aria's TooltipTrigger takes a button, not a radio, so the
 * segment says here when it shows: after a rest of the pointer, at once for the keyboard, and not after Escape.
 */
function Alone({ option }: { option: Segment }) {
  const segment = useRef<HTMLLabelElement>(null);
  const [{ hovered, focused }, setNear] = useState({ hovered: false, focused: false });
  const [rested, setRested] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (!hovered) return setRested(false);
    const wait = setTimeout(() => setRested(true), REST_MS);
    return () => clearTimeout(wait);
  }, [hovered]);
  const open = (rested || focused) && !dismissed;
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setDismissed(true);
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);
  return (
    <>
      <Radio
        ref={segment}
        value={option.id}
        className="ui-segment"
        aria-label={option.label}
        data-icon-only
      >
        {({ isHovered, isFocusVisible }) => (
          <>
            <Icon name={option.icon!} />
            <Watch
              hovered={isHovered}
              focused={isFocusVisible}
              onChange={(near) => {
                setNear(near);
                setDismissed(false);
              }}
            />
          </>
        )}
      </Radio>
      {/* Only the tooltip stands in the trigger, which is told when it is open; it takes its place from the segment. */}
      <TooltipTrigger isOpen={open}>
        <Tooltip triggerRef={segment} className="ui-tooltip">
          {option.label}
        </Tooltip>
      </TooltipTrigger>
    </>
  );
}

/* A radio tells its state to what stands in it; this hands it out. */
function Watch({
  hovered,
  focused,
  onChange,
}: {
  hovered: boolean;
  focused: boolean;
  onChange: (near: { hovered: boolean; focused: boolean }) => void;
}) {
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => latest.current({ hovered, focused }), [hovered, focused]);
  return null;
}

/**
 * One choice out of two to five that stand in a line and set how something is shown, a viewport for one (LUN-11.30). A radio
 * group's behaviour without a sign of choice, since something is always chosen: the chosen segment inverts. All segments are as wide
 * as the widest. Where every segment has an icon and the words do not fit, the icons stand alone; without icons, use a Select.
 * Without options it renders nothing.
 */
export function SegmentedControl({
  label,
  options,
  value,
  onChange,
  iconOnly = false,
  fill = false,
  variant = 'row',
}: {
  /** The accessible name of the whole control. */
  label: string;
  options: readonly Segment[];
  value: string;
  onChange: (id: string) => void;
  /** Icons alone, whatever the room. A segment keeps its label as its name. */
  iconOnly?: boolean;
  /** As wide as its row, instead of as wide as its content. */
  fill?: boolean;
  /** `floating`: over a picture or a working ground, as a floating Button stands. */
  variant?: 'row' | 'floating';
}) {
  const signs = options.every((option) => option.icon);
  const room = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const [short, setShort] = useState(false);

  // The words are measured on a copy that is never seen, so that standing as icons does not change what is measured.
  useLayoutEffect(() => {
    const outer = room.current;
    const inner = words.current;
    if (!outer || !inner) return;
    const read = () => setShort(inner.offsetWidth > outer.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(outer);
    watch.observe(inner);
    return () => watch.disconnect();
  }, [signs, iconOnly]);

  if (options.length === 0) return null;
  const alone = signs && (iconOnly || short);
  return (
    <div ref={room} className="ui-segmented" data-fill={fill || undefined}>
      {signs && !iconOnly && (
        <div className="ui-segmented-measure" aria-hidden="true">
          <div ref={words} className="ui-segmented-words">
            {options.map((option) => (
              <span key={option.id} className="ui-segment">
                <Icon name={option.icon!} />
                <span>{option.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <RadioGroup
        aria-label={label}
        orientation="horizontal"
        value={value}
        onChange={onChange}
        className="ui-segments"
        data-variant={variant === 'floating' ? 'floating' : undefined}
      >
        {options.map((option) =>
          alone ? (
            <Alone key={option.id} option={option} />
          ) : (
            <Radio key={option.id} value={option.id} className="ui-segment">
              {option.icon && <Icon name={option.icon} />}
              <span className="ui-segment-name">{option.label}</span>
            </Radio>
          ),
        )}
      </RadioGroup>
    </div>
  );
}
