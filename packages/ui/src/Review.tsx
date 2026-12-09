import { useEffect, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Button, IconButton } from './Button';
import { Menu, MenuItem, MenuTrigger, Popover } from './overlays';
import { RadioGroup } from './RadioGroup';
import { Select } from './Select';
import { TextField } from './TextField';

/*
 * The review layer (LUN-12.48 to 12.50): comments people leave and findings a check reports, on any target a Workspace
 * names (a paragraph, a segment, a 3D object, a clip). These are the parts and the types; the adapter (the targets, where the selection
 * is, how to reveal a target, how to check) and the state (the threads, the undo, the filters) are the host's.
 */

/** One message: a comment or a reply. `at` is the time shown beside the author, as the person's clock says it. */
export type ReviewMessage = { id: string; author: string; text: string; at?: string };
/** A comment on a target, with its replies. */
export type ReviewThread = ReviewMessage & {
  target: string;
  resolved: boolean;
  replies: ReviewMessage[];
};
/** What a check reports about a target. */
export type ReviewFinding = { target: string; reason: string };
/** What a Workspace can be commented on: a paragraph, an object, a clip. */
export type ReviewTarget = { id: string; label: string };
/** What is on a target: a comment, findings, and whether it is the current one. */
export type ReviewMark = {
  target: string;
  label: string;
  /** Null when no comment is shown on the target; `open` when any of them is unresolved. */
  comment: { open: boolean } | null;
  findings: readonly string[];
  active: boolean;
};

/** A finding's warning line, as the Timeline draws it on a clip: a short upright line in the warning colour, no words (the reason is in the pin's name). */
export function FindingMark({ style, className }: { style?: CSSProperties; className?: string }) {
  return (
    <i
      className={`ui-finding-mark${className ? ` ${className}` : ''}`}
      style={style}
      aria-hidden="true"
    />
  );
}

/**
 * A mark on the work (LUN-12.48): the comment's pin at the target, inverted while it is the current one (LUN-12.12), and a finding as
 * the warning line beside it. With no comment shown the pin is the warning sign. The host places it: the pin takes the `style` of the
 * place and a Workspace decides where it stands (a margin, the end of a clip, beside a 3D object).
 */
export function ReviewPin({
  mark,
  onOpen,
  style,
  line = true,
  labels,
}: {
  mark: ReviewMark;
  onOpen: () => void;
  style?: CSSProperties;
  /** False where the Workspace draws the finding's line along the target itself (text). */
  line?: boolean;
  labels: {
    /** The pin's name when it carries comments. */
    comments: (target: string) => string;
    /** The pin's name when it carries findings only: with their reasons. */
    findings: (target: string, reasons: readonly string[]) => string;
  };
}) {
  const finding = line && mark.findings.length > 0;
  return (
    <div className="ui-review-pin" style={style} data-finding={finding || undefined}>
      {finding && <FindingMark />}
      <IconButton
        icon={
          mark.comment
            ? mark.comment.open
              ? 'message-circle'
              : 'message-circle-check'
            : 'alert-triangle'
        }
        label={
          mark.comment ? labels.comments(mark.label) : labels.findings(mark.label, mark.findings)
        }
        variant={mark.active ? 'solid' : 'ghost'}
        onPress={onOpen}
      />
    </div>
  );
}

/** The field to write a comment or a reply in: Enter sends, Shift+Enter breaks the line, Escape lets go (`onCancel`), as in every chat. */
export function CommentComposer({
  label,
  value,
  onChange,
  onSend,
  onCancel,
  sendLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onCancel: () => void;
  sendLabel: string;
}) {
  return (
    <div className="ui-composer">
      <TextField
        label={label}
        multiline
        value={value}
        onChange={onChange}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            onSend();
          } else if (event.key === 'Escape') onCancel();
          else event.continuePropagation();
        }}
      />
      <IconButton icon="send" label={sendLabel} isDisabled={!value.trim()} onPress={onSend} />
    </div>
  );
}

/**
 * One comment and its replies (LUN-12.48): a card with a tail to the side it stands on (everyone else's on the left in the page colour,
 * yours on the right in the selected grey). Pressing it unfolds it in place: inverted while open (LUN-12.12), its replies joined by the
 * still line of a flow (LUN-11.64), a field to answer, and the actions beyond replying. The check at its corner resolves it: flat on the
 * block surface, one line. The host owns the thread and which one is open; `onOpen` and `onClose` ask for it.
 */
export function CommentThread({
  thread,
  me,
  name,
  open,
  onOpen,
  onClose,
  onResolve,
  onReply,
  onDelete,
  onMove,
  moveTargets = [],
  labels,
}: {
  thread: ReviewThread;
  /** The person signed in: their comments stand on the right and are called "You". */
  me: string;
  /** The words for an author. */
  name: (author: string) => string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onResolve: () => void;
  /** The reply to send; without it there is no field to answer. */
  onReply?: (text: string) => void;
  /** With it the open comment has a Delete action. */
  onDelete?: () => void;
  /** With it the open comment has a Move action to one of `moveTargets`. */
  onMove?: (target: string) => void;
  moveTargets?: readonly ReviewTarget[];
  labels: {
    thread: (author: string) => string;
    you: string;
    actions: string;
    move: string;
    delete: string;
    moveTo: string;
    cancelMove: string;
    resolve: string;
    reopen: string;
    replies: string;
    count: (replies: number) => string;
    /** The reply field's name: who is answered (`mine` for the person's own comment). */
    reply: (author: string, mine: boolean) => string;
    send: string;
  };
}) {
  const [moving, setMoving] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => {
    if (!open) {
      setMoving(false);
      setText('');
    }
  }, [open]);
  const side = (who: string) => (who === me ? 'mine' : 'theirs');
  const head = (entry: ReviewMessage, end?: ReactNode) => (
    <span className="ui-bubble-head">
      <strong>{entry.author === me ? labels.you : name(entry.author)}</strong>
      {entry.at && <small>{entry.at}</small>}
      {end}
    </span>
  );
  const send = () => {
    const value = text.trim();
    if (!value) return;
    onReply?.(value);
    setText('');
  };
  return (
    <article
      role="listitem"
      className="ui-thread"
      data-thread={thread.id}
      data-side={side(thread.author)}
      data-open={open || undefined}
      data-resolved={thread.resolved || undefined}
      aria-label={labels.thread(name(thread.author))}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) onClose();
      }}
    >
      <div className="ui-bubble" data-side={side(thread.author)}>
        {head(
          thread,
          <>
            {/* What a comment allows beyond replying shows once it is open. */}
            {open && (onDelete || onMove) && (
              <MenuTrigger>
                <IconButton icon="dots" label={labels.actions} variant="text" />
                <Popover placement="bottom end">
                  <Menu
                    aria-label={labels.actions}
                    onAction={(key) => (key === 'delete' ? onDelete?.() : setMoving(true))}
                  >
                    {onMove && <MenuItem id="move">{labels.move}</MenuItem>}
                    {onDelete && <MenuItem id="delete">{labels.delete}</MenuItem>}
                  </Menu>
                </Popover>
              </MenuTrigger>
            )}
            <IconButton
              icon={thread.resolved ? 'circle-check' : 'check'}
              label={thread.resolved ? labels.reopen : labels.resolve}
              variant="text"
              aria-pressed={thread.resolved}
              onPress={onResolve}
            />
          </>,
        )}
        <Button
          variant="text"
          className="ui-bubble-text"
          aria-expanded={open}
          onPress={() => (open ? onClose() : onOpen())}
        >
          {thread.text}
        </Button>
        {!open && thread.replies.length > 0 && (
          <small className="ui-bubble-count">{labels.count(thread.replies.length)}</small>
        )}
      </div>
      <div className="ui-fold" data-open={open || undefined}>
        <div className="ui-thread-more" inert={!open}>
          {open && moving && onMove && (
            <div className="ui-composer">
              <Select
                label={labels.moveTo}
                placeholder={labels.moveTo}
                value=""
                choices={moveTargets.filter(({ id }) => id !== thread.target)}
                onChange={(id) => {
                  setMoving(false);
                  onMove(id);
                }}
              />
              <IconButton
                icon="x"
                label={labels.cancelMove}
                variant="text"
                onPress={() => setMoving(false)}
              />
            </div>
          )}
          {thread.replies.length > 0 && (
            <ol className="ui-thread-replies" aria-label={labels.replies}>
              {thread.replies.map((entry) => (
                <li key={entry.id} data-side={side(entry.author)}>
                  <div className="ui-bubble" data-side={side(entry.author)}>
                    {head(entry)}
                    <p>{entry.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {open && !thread.resolved && onReply && (
            <CommentComposer
              label={labels.reply(name(thread.author), thread.author === me)}
              value={text}
              onChange={setText}
              onSend={send}
              onCancel={onClose}
              sendLabel={labels.send}
            />
          )}
        </div>
      </div>
    </article>
  );
}

/** The comments on one part, under a divider that names it (the part's name and its kind on the text edge, then a line). `draft` is the composer while a new comment is written there. */
export function CommentGroup({
  id,
  label,
  kind,
  groupLabel,
  threadsLabel,
  children,
  draft,
}: {
  /** The target's id, kept as `data-group` for a host that follows the scroll. */
  id: string;
  label: string;
  kind: string;
  /** The section's name for a screen reader (`Comments on …`). */
  groupLabel: string;
  threadsLabel: string;
  children?: ReactNode;
  draft?: ReactNode;
}) {
  return (
    <section className="ui-comment-group" data-group={id} aria-label={groupLabel}>
      <header className="ui-comment-divider">
        <span>{label}</span>
        <small>{kind}</small>
      </header>
      {children && (
        <div className="ui-threads" role="list" aria-label={threadsLabel}>
          {children}
        </div>
      )}
      {draft && <div className="ui-comment-draft">{draft}</div>}
    </section>
  );
}

/**
 * The comments as an Inspector section (LUN-12.48): a head that stays at the top (what is shown in words, a button to add a comment on
 * the selection, a button for the filter that unfolds in place, never over the Inspector), then the page's comments and one
 * `CommentGroup` per part. The filter is a radio group per question. `listRef` gives the host the scrolling list, to follow it.
 */
export function CommentList({
  summary,
  addLabel,
  onAdd,
  filterLabel,
  filtering,
  onFilter,
  filtered,
  filters,
  listRef,
  children,
}: {
  /** What is shown, in words: `All threads · everyone`. */
  summary: string;
  addLabel: string;
  onAdd: () => void;
  filterLabel: string;
  /** Whether the filter is unfolded, and the request to change it. */
  filtering: boolean;
  onFilter: (open: boolean) => void;
  /** Whether a filter is on: the button shows it. */
  filtered: boolean;
  filters: readonly {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: readonly { id: string; label: string }[];
  }[];
  listRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  return (
    <div className="ui-comment-list">
      <div className="ui-comment-head">
        <div className="ui-comment-bar">
          <p aria-live="polite">{summary}</p>
          <IconButton icon="plus" label={addLabel} variant="text" onPress={onAdd} />
          <IconButton
            icon={filtered ? 'filter-check' : 'filter'}
            label={filterLabel}
            variant={filtering ? 'solid' : 'text'}
            aria-expanded={filtering}
            onPress={() => onFilter(!filtering)}
          />
        </div>
        <div className="ui-fold" data-open={filtering || undefined}>
          <div className="ui-comment-filter" inert={!filtering}>
            {filters.map((group) => (
              <div key={group.label} className="ui-comment-filter-group">
                <p>{group.label}</p>
                <RadioGroup
                  label={group.label}
                  options={group.options}
                  value={group.value}
                  onChange={group.onChange}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ui-comment-groups" ref={listRef}>
        {children}
      </div>
    </div>
  );
}
