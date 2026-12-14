import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { IconButton } from './Button';
import { Splitter } from './Splitter';
import { TabPanel, Tabs } from './Tabs';
import { useMore } from './more';

/**
 * The open chats as folder tabs on the card of an `AskBar` (decision AK3): the chosen tab is a tongue of the card's ground that
 * runs out into its conversation, set off by the card's shadow. The chosen one can be closed; an arrow stands at a side only while
 * more tabs lie there; the plus for a new chat keeps its place at the end; a handle in the card's top edge changes the height of
 * the conversation, the same for every chat, so that the tabs stay where they are. Closing a tab does not delete the chat.
 * @alpha
 */
export function ChatTabs({
  options,
  value,
  height,
  minHeight = 120,
  maxHeight = 480,
  defaultHeight,
  quietPlus = false,
  onChange,
  onClose,
  onNew,
  onHeight,
  onField,
  labels,
  children,
}: {
  options: readonly { id: string; label: string }[];
  value: string;
  /** The conversation's height in px. */
  height: number;
  minHeight?: number;
  maxHeight?: number;
  /** What a double press on the handle goes back to; without it the double press does nothing. */
  defaultHeight?: number;
  /** The plus shows only under the pointer or with focus in the tabs. */
  quietPlus?: boolean;
  onChange: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
  onHeight: (height: number) => void;
  /** A press with the pointer goes back to the field. */
  onField: () => void;
  labels: {
    tabs: string;
    close: string;
    height: string;
    earlier: string;
    later: string;
    add: string;
  };
  /** The conversation of the chosen chat. */
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const row = () => box.current!.querySelector<HTMLElement>('.ui-tabs-row')!;
  // The room for the last tab's run-out is not a tab, so a few pixels do not count.
  const over = useMore(row, 20, options.length);
  // The package brings the chosen tab into view before React Aria has drawn a new one.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      row()
        .querySelector('[data-selected]')
        ?.scrollIntoView({ inline: 'nearest', block: 'nearest' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [value, options.length]);
  const step = (side: number) => {
    row().scrollBy({ left: side * row().clientWidth * 0.6, behavior: 'smooth' });
    onField();
  };
  return (
    <div
      ref={box}
      className="ui-ask-chats"
      data-more-left={over.left || undefined}
      data-more-right={over.right || undefined}
      data-plus={quietPlus ? 'hover' : undefined}
      style={{ '--chat-height': `${height}px` } as CSSProperties}
      // A frame later: a tab takes focus itself. The arrow keys stay on the tabs.
      onClickCapture={(event) => {
        if (event.detail > 0 && (event.target as Element).closest('[role="tab"]'))
          requestAnimationFrame(onField);
      }}
      // Letting go of the handle goes back to the field.
      onPointerUp={(event) => {
        if ((event.target as Element).closest('[role="separator"]')) onField();
      }}
    >
      <Splitter
        label={labels.height}
        orientation="horizontal"
        reverse
        value={height}
        min={minHeight}
        max={maxHeight}
        onChange={onHeight}
        onReset={() => defaultHeight !== undefined && onHeight(defaultHeight)}
      />
      <Tabs
        label={labels.tabs}
        options={options}
        value={value}
        onChange={onChange}
        onClose={onClose}
        closeLabel={labels.close}
      >
        {options.map(({ id }) => (
          <TabPanel key={id} id={id}>
            {children}
          </TabPanel>
        ))}
      </Tabs>
      {over.left && (
        <IconButton
          className="ui-ask-earlier"
          icon="chevron-left"
          label={labels.earlier}
          variant="text"
          onPress={() => step(-1)}
        />
      )}
      {over.right && (
        <IconButton
          className="ui-ask-later"
          icon="chevron-right"
          label={labels.later}
          variant="text"
          onPress={() => step(1)}
        />
      )}
      <IconButton
        className="ui-ask-plus"
        icon="plus"
        label={labels.add}
        variant="text"
        onPress={() => {
          onNew();
          onField();
        }}
      />
    </div>
  );
}
