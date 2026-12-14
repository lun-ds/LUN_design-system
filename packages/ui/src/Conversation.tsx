import { useEffect, useRef, type ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Icon, type IconName } from './Icon';
import { useChangeOfFace } from './disclose';

/*
 * A conversation in LUN's own words (decision AK5): what is said is a step of a flow, not a bubble. Who said it stands at the left
 * as a marker (the Stepper's: a text line with 4 px around it), what follows is joined to it by the line that fills when the step
 * is done (LUN-11.64). The one that leads is strong, what follows is read (LUN-3.12); times are footnotes. No grounds, no boxes,
 * no sides: space keeps one exchange from the next (LUN-7.3). Earlier ones wait folded and open where they stand: access stays,
 * content closes (LUN-1.3). Chats and comments are drawn with these parts.
 */

/** Who said it: a person's initials or the assistant's sign. `current` is inverted, `quiet` is on the selected surface, none is bare. */
export function Marker({
  sign,
  tone,
}: {
  sign: { initials: string } | { icon: IconName };
  tone?: 'current' | 'quiet';
}) {
  return (
    <span className="ui-convo-author" data-tone={tone} aria-hidden="true">
      {'icon' in sign ? <Icon name={sign.icon} /> : sign.initials}
    </span>
  );
}

/** One step: its marker, the line to the next step (`filled` once that one is done) and what was said. */
export function Turn({
  marker,
  line,
  answer = false,
  children,
}: {
  marker: ReactNode;
  line?: 'open' | 'filled';
  /** The reply to the step before, in the same exchange. */
  answer?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="ui-convo-turn" data-assistant={answer || undefined}>
      <div className="ui-convo-lane">
        {marker}
        {line && (
          <span
            className="flow-line"
            aria-hidden="true"
            data-filled={line === 'filled' || undefined}
          >
            <span className="flow-line-fill" />
          </span>
        )}
      </div>
      <div className="ui-convo-body">{children}</div>
    </div>
  );
}

/** A footnote of a conversation: a time, a name, who made it. */
export function TurnNote({ children }: { children: ReactNode }) {
  return <small className="ui-convo-when">{children}</small>;
}

/**
 * What leads a step: the words, strong (`plain` for what follows, which is read), and the time as a footnote. With `onPress` it is the
 * button that folds and unfolds the exchange (`expanded`), with a chevron unless `chevron` is false; the times stand under one another
 * with or without it. `actions` (a menu, a check) stand at the line's end, outside the button.
 */
export function TurnHead({
  speaker,
  children,
  time,
  onPress,
  expanded,
  chevron = true,
  plain = false,
  actions,
}: {
  /** Who said it, for a screen reader. */
  speaker: string;
  children: ReactNode;
  time?: ReactNode;
  onPress?: () => void;
  expanded?: boolean;
  chevron?: boolean;
  plain?: boolean;
  actions?: ReactNode;
}) {
  const row = (
    <>
      <span className="ui-visually-hidden">{speaker}: </span>
      <span className="ui-convo-question">{children}</span>
      {time && <span className="ui-convo-when">{time}</span>}
      {onPress && chevron && <Icon name={expanded ? 'chevron-down' : 'chevron-right'} />}
    </>
  );
  const main = onPress ? (
    <AriaButton
      className="ui-convo-asked"
      data-plain={plain || undefined}
      aria-expanded={expanded}
      onPress={onPress}
    >
      {row}
    </AriaButton>
  ) : (
    <div className="ui-convo-asked" data-plain={plain || undefined}>
      {row}
    </div>
  );
  return actions ? (
    <div className="ui-convo-head">
      {main}
      {actions}
    </div>
  ) : (
    main
  );
}

/** A folded step's words in one line, under its question; a press on it opens the exchange too (the question is the button for the keyboard). */
export function Gist({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  return (
    <p className="ui-convo-gist" onClick={onPress}>
      {children}
    </p>
  );
}

/** Steps that belong together. Folding or unfolding it grows or shrinks it as a disclosure does (LUN-9.9). */
export function Exchange({ folded = false, children }: { folded?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useChangeOfFace(box, box, folded ? 'folded' : 'open');
  return (
    <div ref={box} className="ui-convo-exchange" data-folded={folded || undefined}>
      {children}
    </div>
  );
}

/** What the assistant or a person made or changed: one row that names it and says where it stands. The thing itself is elsewhere. */
export function Made({
  icon,
  name,
  state,
  onPress,
}: {
  icon: IconName;
  name: string;
  state: string;
  onPress?: () => void;
}) {
  const row = (
    <>
      <Icon name={icon} />
      <span>{name}</span>
      <span className="ui-convo-state">{state}</span>
    </>
  );
  return onPress ? (
    <AriaButton className="ui-convo-made" onPress={onPress}>
      {row}
    </AriaButton>
  ) : (
    <div className="ui-convo-made" role="group" aria-label={name}>
      {row}
    </div>
  );
}

/**
 * The scrolling conversation of a chat (decision AK5): a log that keeps what is new at its foot, next to the field, and keeps its
 * foot where it was when the card takes room from it. `follow` changes when something new arrives.
 * @alpha
 */
export function Conversation({
  label,
  follow,
  children,
}: {
  label: string;
  follow: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [follow]);
  useEffect(() => {
    const element = box.current!;
    let height = element.clientHeight;
    const sizes = new ResizeObserver(() => {
      element.scrollTop += height - element.clientHeight;
      height = element.clientHeight;
    });
    sizes.observe(element);
    return () => sizes.disconnect();
  }, []);
  return (
    <div ref={box} className="ui-convo-thread" role="log" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
