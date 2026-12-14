import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { Pressable } from 'react-aria-components';
import { Button, IconButton } from './Button';
import { CategoryDot, type Category } from './CategoryDot';
import { Icon, type IconName } from './Icon';
import { useChangeOfFace } from './disclose';

/*
 * The Anchor as an ask field (decision AK1): the same card as the Anchor with one more thing, who receives. The cell says who
 * (the index, an assistant, a person), the field says what, and, where the host gives one, the word at the end says about what.
 * It has no cross: Escape clears the field. The first character is the grammar: `/` lists commands, `@` lists who can be
 * addressed. What the rows, the conversation and the answers are is the product's; this part holds the card, the field and the
 * motion.
 */

/** What the first character of the field asks for. */
export function parse(text: string): { kind: 'search' | 'command' | 'address'; term: string } {
  const kind = text.startsWith('/') ? 'command' : text.startsWith('@') ? 'address' : 'search';
  return { kind, term: (kind === 'search' ? text : text.slice(1)).trim().toLowerCase() };
}

/** Who receives: an icon of the set, or a person's initials. */
export type Sign = { icon: IconName } | { initials: string };
export type AskRow = {
  id: string;
  label: string;
  /** What is in it, in one line after the name: the text found, the last thing said. */
  detail?: string;
  /** Stands under the cell, in the column of the icon. */
  sign?: Sign;
  /** Said once at the row's end: where a chat belongs, or how a command is typed. */
  aside?: string;
  category?: Category;
  /** The aside is a footnote, such as a time. */
  note?: boolean;
};
export type AskGroup = { id: string; label: string; rows: readonly AskRow[] };

const SHOWN = 6;

/** What was typed, where it stands in a text. */
function Match({ text, term }: { text: string; term: string }) {
  const at = term ? text.toLowerCase().indexOf(term) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + term.length)}</mark>
      {text.slice(at + term.length)}
    </>
  );
}

function SignOf({ sign }: { sign: Sign }) {
  return 'icon' in sign ? <Icon name={sign.icon} /> : <span>{sign.initials}</span>;
}

/**
 * The Anchor that can also ask.
 * @alpha
 */
export function AskBar({
  hidden = false,
  label,
  context,
  category = 'system',
  to,
  sendLabel,
  sendVariant = 'solid',
  onCell,
  onCellHold,
  cellLabel,
  placeholder,
  above,
  groups,
  firstActive = false,
  thread,
  working = false,
  stay = false,
  value,
  open,
  inputRef,
  moreLabel,
  emptyLabel,
  onChange,
  onOpenChange,
  onChoose,
  onSend,
  onBack,
}: {
  hidden?: boolean;
  /** The field's name and placeholder: it changes with who receives. */
  label: string;
  /** What is searched, or where a comment goes. Without it the bar ends with the field. */
  context?: string;
  category?: Category;
  to: Sign;
  /** With it a button at the end sends what is written; it is there only while there is something to send. */
  sendLabel?: string;
  /** Volcano where sending is the view's commit, else solid. */
  sendVariant?: 'primary' | 'solid';
  /** With it the cell of a taken bar is a button that changes who receives. */
  onCell?: () => void;
  /** The cell is held down, or let go: a control held in place of a key (the Point prototype). */
  onCellHold?: (held: boolean) => void;
  /** The name of the cell as a button. */
  cellLabel?: string;
  /** What stands in the empty well in place of the field's name: the sentence that is running. */
  placeholder?: string;
  /** A control on the card above the well, shown while the bar is taken. */
  above?: ReactNode;
  groups: readonly AskGroup[];
  /** Commands and addressees: the first row is active without an arrow key. */
  firstActive?: boolean;
  /** The conversation, on the card above the well where the results stand. Rows take its place while there are any. */
  thread?: ReactNode;
  /** An answer is on its way: the working line runs at the foot of the well (LUN-17.28). */
  working?: boolean;
  /** The bar stays taken when focus leaves it; Escape closes it. */
  stay?: boolean;
  value: string;
  open: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
  moreLabel: string;
  /** The words for a search that found nothing. */
  emptyLabel?: string;
  onChange: (text: string) => void;
  onOpenChange: (open: boolean, restoreFocus?: boolean) => void;
  /** A row was chosen. True keeps the bar taken with the field in focus. */
  onChoose: (id: string) => boolean;
  /** Enter with no active row. */
  onSend: () => void;
  /** Escape or Backspace in an empty field: true when the host let go of who receives. */
  onBack: () => boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const listId = useId();
  const filled = groups.filter((group) => group.rows.length > 0);
  const shown = filled.map((group) => ({
    ...group,
    rows: expanded ? group.rows : group.rows.slice(0, SHOWN),
  }));
  const rows = shown.flatMap((group) => group.rows);
  const active =
    rows.find((row) => row.id === activeId) ?? (firstActive && !activeId ? rows[0] : undefined);
  const optionId = (id: string) => `${listId}-${id}`;
  const listed = open && rows.length > 0;
  const empty = rows.length === 0 && !thread && Boolean(value && emptyLabel);
  // The card unfolds above the well only for something to show.
  const unfolded = open && (listed || empty || Boolean(thread) || Boolean(above));
  const held = useRef<ReactNode>(null);
  const inner = useRef<HTMLDivElement>(null);
  useChangeOfFace(frame, inner, !unfolded ? 'none' : listed ? 'list' : thread ? 'thread' : 'other');
  // The typed text decides the rows, so what was active or unfolded belongs to the text before.
  useEffect(() => {
    setExpanded(false);
    setActiveId(null);
  }, [value]);
  const choose = (id: string) => {
    if (onChoose(id)) input.current?.focus();
    else onOpenChange(false);
  };
  const content = (
    <>
      {!listed && thread}
      <div
        id={listId}
        className="ui-command-list"
        role="listbox"
        aria-label={label}
        hidden={!listed}
      >
        {shown.map((group) => (
          <div key={group.id} role="group" aria-label={group.label}>
            <div className="ui-command-group" aria-hidden="true">
              {group.label}
            </div>
            {group.rows.map((row) => (
              <Pressable key={row.id} onPress={() => choose(row.id)}>
                <div
                  id={optionId(row.id)}
                  role="option"
                  aria-selected={active?.id === row.id}
                  tabIndex={-1}
                  className="ui-command-result ui-ask-row"
                >
                  {row.sign && (
                    <span
                      className="ui-ask-sign"
                      data-initials={'initials' in row.sign || undefined}
                      aria-hidden="true"
                    >
                      <SignOf sign={row.sign} />
                    </span>
                  )}
                  <span className="ui-ask-name">{row.label}</span>{' '}
                  {row.detail && (
                    <span className="ui-ask-detail">
                      <Match text={row.detail} term={parse(value).term} />
                    </span>
                  )}
                  {row.aside && (
                    <span className="ui-ask-aside" data-note={row.note || undefined}>
                      {row.aside}
                      {row.category && <CategoryDot category={row.category} />}
                    </span>
                  )}
                </div>
              </Pressable>
            ))}
          </div>
        ))}
      </div>
      {open && empty && <p className="ui-command-empty">{emptyLabel}</p>}
      {listed && !expanded && filled.some((group) => group.rows.length > SHOWN) && (
        <Button variant="text" onPress={() => setExpanded(true)}>
          {moreLabel}
        </Button>
      )}
      {open && above}
    </>
  );
  return (
    <div
      ref={frame}
      hidden={hidden}
      className="shell-anchor-frame ui-ask-bar"
      data-open={open || undefined}
      data-working={working || undefined}
      // A press anywhere on the bar takes the field.
      onPointerDown={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest(
            'textarea, input, [role="option"], [role="tab"], button, [tabindex="0"]',
          )
        )
          return;
        event.preventDefault();
        input.current?.focus();
      }}
      onBlur={(event) => {
        if (open && !stay && !frame.current?.contains(event.relatedTarget)) onOpenChange(false);
      }}
    >
      <div className="ui-command-results" data-listed={unfolded || undefined} inert={!unfolded}>
        <div ref={inner} className="ui-command-results-inner">
          {/* While the card folds, what it held is still seen going: the host has already let go of it. */}
          {unfolded ? (held.current = content) : held.current}
        </div>
      </div>
      <div className="ui-command-search">
        {onCell && 'icon' in to ? (
          <IconButton
            className="ui-command-icon ui-ask-cell"
            variant="text"
            icon={to.icon}
            label={cellLabel ?? label}
            onPressStart={() => onCellHold?.(true)}
            onPressEnd={() => onCellHold?.(false)}
            onPress={() => {
              // At rest a press takes the bar, as a press anywhere on it does; only a taken bar changes who receives.
              if (open) onCell();
              input.current?.focus();
            }}
          />
        ) : (
          // The field's name says who receives; the sign repeats it for the eye.
          <span className="ui-command-icon ui-ask-cell" aria-hidden="true">
            <SignOf sign={to} />
          </span>
        )}
        <textarea
          ref={(element) => {
            input.current = element;
            if (typeof inputRef === 'function') inputRef(element);
            else if (inputRef) inputRef.current = element;
          }}
          className="ui-command-input ui-ask-input"
          rows={1}
          value={value}
          aria-label={label}
          aria-describedby={context ? `${listId}-context` : undefined}
          aria-autocomplete="list"
          aria-controls={listed ? listId : undefined}
          aria-activedescendant={listed && active ? optionId(active.id) : undefined}
          placeholder={placeholder ?? label}
          autoComplete="off"
          onChange={(event) => {
            onChange(event.target.value);
            onOpenChange(true);
          }}
          onFocus={() => onOpenChange(true)}
          onKeyDown={(event) => {
            // Enter while an input method composes belongs to the composition (LUN-11.88).
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && open) {
              event.preventDefault();
              event.stopPropagation();
              if (value) onChange('');
              else if (!onBack()) onOpenChange(false, true);
            } else if (event.key === 'Backspace' && !value) {
              onBack();
            } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && rows.length > 0) {
              event.preventDefault();
              const index = active ? rows.indexOf(active) : -1;
              const next =
                event.key === 'ArrowDown'
                  ? (index + 1) % rows.length
                  : (index <= 0 ? rows.length : index) - 1;
              setActiveId(rows[next].id);
              document
                .getElementById(optionId(rows[next].id))
                ?.scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'Enter' && !event.shiftKey) {
              // Shift+Enter breaks the line, as in a comment (LUN-12.49).
              event.preventDefault();
              if (listed && active) choose(active.id);
              else if (value.trim()) onSend();
            }
          }}
        />
        {context && (
          <>
            <span id={`${listId}-context`} className="ui-command-context">
              {context}
            </span>
            <CategoryDot category={category} />
          </>
        )}
        {open && sendLabel && value.trim() && (
          <IconButton
            className="ui-ask-send"
            variant={sendVariant}
            icon="arrow-up"
            label={sendLabel}
            onPress={() => {
              onSend();
              input.current?.focus();
            }}
          />
        )}
      </div>
    </div>
  );
}
