import { useRef, useState, type ReactNode } from 'react';
import { Disclosure as AriaDisclosure, DisclosurePanel, Heading } from 'react-aria-components';
import { Button } from './Button';
import { useChangeOfFace } from './disclose';

/**
 * Detail on request: a quiet line, a control high, with an arrow before its name; pressing it (Enter or Space) opens what stands
 * under it, on the text edge of the name. It grows and goes back as a disclosure does (LUN-9.9), at once under reduced motion.
 * `title` names it; `level` is the level of the heading the line stands in. Uncontrolled from `defaultExpanded`, or controlled by
 * `isExpanded` and `onExpandedChange`.
 * @alpha
 */
export function Disclosure({
  title,
  children,
  level = 3,
  defaultExpanded = false,
  isExpanded,
  onExpandedChange,
}: {
  title: string;
  children: ReactNode;
  level?: 2 | 3 | 4;
  defaultExpanded?: boolean;
  isExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}) {
  const [own, setOwn] = useState(defaultExpanded);
  const expanded = isExpanded ?? own;
  const card = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useChangeOfFace(card, content, expanded ? 'open' : 'closed');
  return (
    <AriaDisclosure
      ref={card}
      className="ui-disclosure"
      isExpanded={expanded}
      onExpandedChange={(next) => {
        setOwn(next);
        onExpandedChange?.(next);
      }}
    >
      <Heading level={level} className="ui-disclosure-heading">
        <Button slot="trigger" variant="text" icon={expanded ? 'chevron-down' : 'chevron-right'}>
          {title}
        </Button>
      </Heading>
      <DisclosurePanel className="ui-disclosure-panel">
        <div ref={content} className="ui-disclosure-body">
          {children}
        </div>
      </DisclosurePanel>
    </AriaDisclosure>
  );
}
