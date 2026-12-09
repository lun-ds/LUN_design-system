import { useEffect, useId, useRef, useState, type Ref } from 'react';
import { Input, Label, Pressable, SearchField } from 'react-aria-components';
import { Button } from '../Button';
import { CategoryDot, type Category } from '../CategoryDot';
import { ClearButton } from '../FieldEnds';
import { Icon } from '../Icon';
import { focusAfterCommit, returnTarget, takesFocus } from './focus-return';

export type SearchResult = { id: string; label: string };
/** A group of results. The product decides what a provider searches; the Anchor only lists. */
export type SearchProvider = {
  id: string;
  label: string;
  query: (text: string) => readonly SearchResult[];
};

const SHOWN = 6;

/**
 * The Anchor's search: open or closed, and where focus goes when it closes. Pass `input` to the `AnchorBar` and `open`, `setOpen`
 * to it. `show` is what the Rail's search icon at size XS runs (LUN-17.2).
 */
export function useAnchorSearch() {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const from = useRef<HTMLElement | null>(null);
  const fallback = () => document.querySelector<HTMLElement>('main:not([hidden], [inert])');
  const close = () => {
    setOpen(false);
    focusAfterCommit(returnTarget(from.current, takesFocus, fallback()));
  };
  // The last element outside the Anchor that had focus: a search begun by focusing the field started from there.
  const last = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const remember = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement && !event.target.closest('.shell-anchor-frame'))
        last.current = event.target;
    };
    document.addEventListener('focusin', remember);
    return () => document.removeEventListener('focusin', remember);
  }, []);
  const show = () => {
    if (!open) {
      const now = document.activeElement;
      from.current =
        now instanceof HTMLElement && now !== input.current && now !== document.body
          ? now
          : last.current;
    }
    setOpen(true);
    input.current?.focus();
  };
  // A closed Anchor can be undrawn at size XS, so focus follows its opening render.
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  return {
    open,
    setOpen,
    input,
    show,
    close,
    /** For `onOpenChange`: closing with `restore` sends focus back to where the search began. */
    onOpenChange: (next: boolean, restore?: boolean) => {
      if (next) show();
      else if (restore) close();
      else setOpen(false);
    },
    /** The Esc layer (`useShellEsc`). */
    esc: { active: () => open, dismiss: close },
  };
}

/**
 * The search anchor (LUN-12.28): one object, a card around one field. At rest it is a bar at the bottom centre with the field's name
 * and, once at its end, what is searched with its category dot. Taken (a press anywhere on it, or focus) it is wider
 * (`--anchor-open-width`), its icon is inverted, the field is a well with the cross of a search field, and the results grow out of the
 * card's top edge. The first Escape clears the field; with nothing to clear, Escape closes. The field draws no focus ring: the inverted
 * icon, the wider bar and the caret show where focus is. It is hidden under a bare Stage (`hidden`), and at size XS undrawn until
 * opened, when the Rail shows its icon instead.
 */
export function AnchorBar({
  hidden = false,
  label,
  context,
  category = 'system',
  clearLabel,
  moreLabel,
  emptyLabel,
  providers,
  open,
  inputRef,
  busy = false,
  onOpenChange,
  onChoose,
}: {
  hidden?: boolean;
  /** The accessible name of the field, and its placeholder. */
  label: string;
  /** What the search covers now: the Workspace, a Stage or an Inspector section. Shown at the end of the bar and read with the field. */
  context: string;
  category?: Category;
  /** The word for the cross that clears the field. */
  clearLabel: string;
  moreLabel: string;
  emptyLabel: string;
  providers: readonly SearchProvider[];
  open: boolean;
  inputRef?: Ref<HTMLInputElement>;
  /** An action is running: the results are not shown. */
  busy?: boolean;
  onOpenChange: (open: boolean, restoreFocus?: boolean) => void;
  /** A result was chosen; `keepOpen` is true with Ctrl or Cmd held. Answer whether it worked. */
  onChoose: (id: string, keepOpen: boolean) => boolean | Promise<boolean>;
}) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const listId = useId();
  const groups = providers
    .map((provider) => ({ ...provider, results: provider.query(query) }))
    .filter((group) => group.results.length > 0);
  const shown = groups.map((group) => ({
    ...group,
    results: expanded ? group.results : group.results.slice(0, SHOWN),
  }));
  const enabled = busy ? [] : shown.flatMap((group) => group.results);
  const active = enabled.find((result) => result.id === activeId);
  const optionId = (id: string) => `${listId}-${id}`;
  // While an action runs its results would read as "no matches", so the list steps aside.
  const listed = open && !busy;
  const search = (text: string) => {
    setQuery(text);
    setExpanded(false);
    setActiveId(null);
  };
  const choose = async (id: string, keep: boolean) => {
    if (await onChoose(id, keep)) {
      if (!keep) search('');
      else input.current?.focus();
    }
  };
  return (
    <div
      ref={frame}
      hidden={hidden}
      className="shell-anchor-frame"
      data-open={open || undefined}
      // A press anywhere on the bar takes the field.
      onPointerDown={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('input, [role="option"], button')
        )
          return;
        event.preventDefault();
        input.current?.focus();
      }}
      onBlur={(event) => {
        if (open && !frame.current?.contains(event.relatedTarget)) onOpenChange(false);
      }}
    >
      {/* The results stay in the page so that they can fold away; closed, they are out of reach. */}
      <div className="ui-command-results" data-listed={listed || undefined} inert={!listed}>
        <div className="ui-command-results-inner">
          {/* A listbox holds options only: with no match it is hidden and the words stand beside it. */}
          <div
            id={listId}
            className="ui-command-list"
            role="listbox"
            aria-label={label}
            hidden={shown.length === 0}
          >
            {shown.map((group) => (
              <div key={group.id} role="group" aria-label={group.label}>
                <div className="ui-command-group" aria-hidden="true">
                  {group.label}
                </div>
                {group.results.map((result) => (
                  <Pressable
                    key={result.id}
                    isDisabled={busy}
                    onPress={(event) => {
                      void choose(result.id, event.metaKey || event.ctrlKey);
                    }}
                  >
                    <div
                      id={optionId(result.id)}
                      role="option"
                      aria-selected={activeId === result.id}
                      aria-disabled={busy}
                      tabIndex={-1}
                      className="ui-command-result"
                    >
                      <span>{result.label}</span>
                    </div>
                  </Pressable>
                ))}
              </div>
            ))}
          </div>
          {shown.length === 0 && <p className="ui-command-empty">{emptyLabel}</p>}
          {!expanded && groups.some((group) => group.results.length > SHOWN) && (
            <Button variant="text" onPress={() => setExpanded(true)}>
              {moreLabel}
            </Button>
          )}
        </div>
      </div>
      <SearchField
        className="ui-command-search"
        value={query}
        onChange={(value) => {
          search(value);
          onOpenChange(true);
        }}
      >
        <Label className="ui-visually-hidden">{label}</Label>
        <span className="ui-command-icon">
          <Icon name="search" />
        </span>
        <Input
          ref={(element) => {
            input.current = element;
            if (typeof inputRef === 'function') inputRef(element);
            else if (inputRef) inputRef.current = element;
          }}
          className="ui-command-input"
          role="combobox"
          aria-describedby={`${listId}-context`}
          aria-autocomplete="list"
          aria-expanded={listed}
          aria-controls={listed ? listId : undefined}
          aria-activedescendant={listed && active ? optionId(active.id) : undefined}
          placeholder={label}
          autoComplete="off"
          onFocus={() => onOpenChange(true)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && open) {
              event.preventDefault();
              event.stopPropagation();
              if (query) search('');
              else onOpenChange(false, true);
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              onOpenChange(true);
              if (enabled.length === 0) {
                setActiveId(null);
                return;
              }
              const index = enabled.findIndex((result) => result.id === activeId);
              const next =
                event.key === 'ArrowDown'
                  ? (index + 1) % enabled.length
                  : (index <= 0 ? enabled.length : index) - 1;
              setActiveId(enabled[next]?.id ?? null);
              if (enabled[next])
                document
                  .getElementById(optionId(enabled[next].id))
                  ?.scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'Enter' && open && active) {
              event.preventDefault();
              void choose(active.id, event.metaKey || event.ctrlKey);
            }
          }}
        />
        <span id={`${listId}-context`} className="ui-command-context">
          {context}
        </span>
        <CategoryDot category={category} />
        {open && (
          <ClearButton
            label={clearLabel}
            onClear={() => {
              search('');
              input.current?.focus();
            }}
          />
        )}
      </SearchField>
    </div>
  );
}
