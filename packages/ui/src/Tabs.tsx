import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Tab,
  TabList,
  TabPanel as AriaTabPanel,
  Tabs as AriaTabs,
  Tooltip,
  TooltipTrigger,
} from 'react-aria-components';
import { Icon } from './Icon';

/** The content of one tab. React Aria renders the panel of the chosen tab only and links it to its tab. */
export function TabPanel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <AriaTabPanel id={id} className="ui-tab-panel">
      {children}
    </AriaTabPanel>
  );
}

/* The wait before a tooltip shows under a resting pointer, as React Aria's own. */
const REST_MS = 1500;

/**
 * The cross of a tab. A tab's children are presentational for a screen reader, so a button in it would be an interactive control
 * inside one: the cross is for the pointer, drawn hidden from a screen reader, and the keyboard closes with Delete. Its tooltip is
 * therefore its own, shown after a rest of the pointer.
 */
function Cross({ word, onClose }: { word: string; onClose: () => void }) {
  const sign = useRef<HTMLSpanElement>(null);
  const [rested, setRested] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  return (
    <>
      <span
        ref={sign}
        className="ui-tab-sign ui-tab-close"
        aria-hidden="true"
        onPointerEnter={() => {
          wait.current = setTimeout(() => setRested(true), REST_MS);
        }}
        onPointerLeave={() => {
          clearTimeout(wait.current);
          setRested(false);
        }}
        onPointerDown={(event) => {
          // A press on the cross is not a press on the tab: the tab is not chosen to be closed.
          event.stopPropagation();
          event.preventDefault();
        }}
        onClick={(event) => {
          event.stopPropagation();
          setRested(false);
          onClose();
        }}
      >
        <Icon name="x" />
      </span>
      <TooltipTrigger isOpen={rested}>
        <Tooltip triggerRef={sign} className="ui-tooltip">
          {word}
        </Tooltip>
      </TooltipTrigger>
    </>
  );
}

export type TabOption = {
  id: string;
  label: string;
  /** Unsaved changes: the words a screen reader reads, and a pencil next to the name (LUN-11.23). */
  unsaved?: string;
};

type Closing =
  | { onClose?: undefined; closeLabel?: undefined }
  | {
      /** Closing a tab: the product removes the option and, if it was the chosen one, chooses another. */
      onClose: (id: string) => void;
      /** The word for closing, as the cross's tooltip, e.g. "Close". */
      closeLabel: string;
    };

/**
 * Views of one object (LUN-11.13): tabs that stand apart, bare at rest, the chosen one inverted. With `onClose` each tab can be
 * closed: by Delete on the tab, or by a cross for the pointer. The pencil of unsaved changes and the cross show on the
 * chosen tab and, on the others, while the pointer or the keyboard is on them; their room is kept, so nothing moves. A row that does
 * not fit scrolls sideways and brings the chosen tab into view. `children` are the `TabPanel`s, one per option, so that each tab's
 * `aria-controls` names a panel that exists.
 */
export function Tabs({
  label,
  options,
  value,
  onChange,
  onClose,
  closeLabel,
  children,
}: {
  label: string;
  options: readonly TabOption[];
  value: string;
  onChange: (id: string) => void;
  children: ReactNode;
} & Closing) {
  const row = useRef<HTMLDivElement>(null);

  // The chosen tab is brought into view when the row runs over.
  useEffect(() => {
    row.current
      ?.querySelector('[data-selected]')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [value]);

  // React Aria's tab passes no aria-keyshortcuts on, so a closable tab says here which key closes it. React Aria draws its tabs
  // after this component has, so the row is watched.
  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const say = () => {
      for (const tab of element.querySelectorAll('[role="tab"]'))
        if (onClose) tab.setAttribute('aria-keyshortcuts', 'Delete');
        else tab.removeAttribute('aria-keyshortcuts');
    };
    say();
    const watch = new MutationObserver(say);
    watch.observe(element, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [onClose]);

  const close = (id: string, byKeyboard: boolean) => {
    const at = options.findIndex((option) => option.id === id);
    const next = options[at + 1] ?? options[at - 1];
    onClose?.(id);
    // The focus does not stay on a tab that is gone: it goes to the next one.
    if (byKeyboard && next)
      requestAnimationFrame(() =>
        row.current?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(next.id)}"]`)?.focus(),
      );
  };

  return (
    <AriaTabs selectedKey={value} onSelectionChange={(key) => onChange(String(key))}>
      <div
        ref={row}
        className="ui-tabs-row"
        // Delete closes the tab the keyboard stands on; the tab tells its id by an attribute.
        onKeyDown={(event) => {
          if (!onClose || (event.key !== 'Delete' && event.key !== 'Backspace')) return;
          const tab = (event.target as HTMLElement).closest<HTMLElement>('[data-tab]');
          if (tab?.dataset.tab) close(tab.dataset.tab, true);
        }}
      >
        <TabList aria-label={label} className="ui-tabs">
          {options.map((option) => (
            <Tab
              key={option.id}
              id={option.id}
              className="ui-tab"
              data-tab={option.id}
              data-closable={onClose ? '' : undefined}
            >
              <span className="ui-tab-name">{option.label}</span>
              {option.unsaved && (
                <span className="ui-tab-sign" role="img" aria-label={option.unsaved}>
                  <Icon name="pencil" />
                </span>
              )}
              {onClose && <Cross word={closeLabel} onClose={() => close(option.id, false)} />}
            </Tab>
          ))}
        </TabList>
      </div>
      {children}
    </AriaTabs>
  );
}
