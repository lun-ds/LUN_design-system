import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Button,
  CommentComposer,
  CommentGroup,
  CommentList,
  CommentThread,
  FindingMark,
  Icon,
  ReviewPin as PinOf,
  Toast,
  type PeekAction,
  type ReviewFinding,
  type ReviewMark,
  type ReviewTarget as Target,
  type ReviewThread,
} from '@lun-ds/ui';
import { FlowThread } from './lab-thread';

/*
 * One review layer for every Workspace: comments people leave and findings checks report, on any target a Workspace
 * names (a paragraph, a segment, a 3D object, a clip). A Workspace gives an adapter: its targets, where the selection is, how to
 * reveal a target and how to check. Everything a person sees and does is the same everywhere: marks on the work, the Peek's
 * "Review marks" to show or hide them, and the Inspector's Comments and Findings sections, where "Add" comments on the selection.
 */

export const PEOPLE = [
  { id: 'maya', label: 'Maya Laurent' },
  { id: 'elliot', label: 'Elliot Park' },
  { id: 'jordan', label: 'Jordan Lee' },
];
export type ReviewTarget = Target;
export type Thread = ReviewThread;
export type Finding = ReviewFinding;
export type ReviewSection = 'comments' | 'findings';
export type Mark = ReviewMark;

const nameOf = (author: string) => PEOPLE.find(({ id }) => id === author)?.label ?? author;
const now = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** The page itself (the document, model or episode): its comments come first, before the groups of the parts. */
export const PAGE = 'page';
/** The person signed in to the Lab. Their comments stand right with the tail on the right, everyone else's left. */
export const ME = 'maya';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const THREAD_WORDS = {
  thread: (author: string) => `Thread by ${author}`,
  you: 'You',
  actions: 'Comment actions',
  move: 'Move…',
  delete: 'Delete',
  moveTo: 'Move to',
  cancelMove: 'Cancel move',
  resolve: 'Resolve thread',
  reopen: 'Reopen thread',
  replies: 'Replies',
  count: (n: number) => `${n} ${n === 1 ? 'reply' : 'replies'}`,
  reply: (author: string, mine: boolean) => `Reply to ${mine ? 'your comment' : author}`,
  send: 'Send',
};
const PIN_WORDS = {
  comments: (target: string) => `Comments on ${target}`,
  findings: (target: string, reasons: readonly string[]) =>
    `${reasons.length === 1 ? 'Finding' : 'Findings'} on ${target}: ${reasons.join('; ')}`,
};

export function useReview({
  targets,
  selected,
  reveal,
  open,
  seed,
  page,
  kind,
  check,
  version = '',
  onAudit,
  flow,
}: {
  targets: readonly ReviewTarget[];
  /** The target of the current selection, where "Comment" starts a thread. */
  selected: string | null;
  reveal: (target: string) => void;
  /** Opens an Inspector section (the Workspace's pane). */
  open: (section: ReviewSection) => void;
  seed: readonly Thread[];
  /** The page's name: the group of comments on the whole document, model or episode. */
  page: string;
  /** What a target is, beside its name over its group ("Paragraph", "Object", "Clip"). */
  kind: string;
  check: () => readonly Finding[];
  /** Changes when the checked content changes, so a stale report says so. */
  version?: string;
  onAudit?: () => void;
  /** Draw the threads as a chat draws its conversation (a proposal of the Lab). */
  flow?: boolean;
}) {
  const [threads, setThreads] = useState<readonly Thread[]>(seed);
  const [status, setStatus] = useState('all');
  const [author, setAuthor] = useState('all');
  const [filtering, setFiltering] = useState(false);
  /** The one open thread: inverted (LUN-12.12), its replies and a reply field unfolded below it. */
  const [openId, setOpenId] = useState('');
  /** The target a new thread is being written on, in its group. */
  const [drafting, setDrafting] = useState<string | null>(null);
  const [text, setText] = useState('');
  /** The last deletion or move, undone from its Toast (LUN-12.14). */
  const [undo, setUndo] = useState<{ message: string; threads: readonly Thread[] } | null>(null);
  const [activeFinding, setActiveFinding] = useState(-1);
  const [layers, setLayers] = useState({ comments: true, findings: true, resolved: true });
  const [report, setReport] = useState<{
    findings: readonly Finding[];
    at: string;
    version: string;
  } | null>(null);
  const [list, setList] = useState<HTMLDivElement | null>(null);
  const nextId = useRef(0);
  const current = useRef(PAGE);
  /** When the person last moved the list themselves; a scroll a script or a focus makes does not choose a part. */
  const moved = useRef(-Infinity);
  const revealRef = useRef(reveal);
  revealRef.current = reveal;

  const labelFor = (target: string) =>
    target === PAGE ? page : (targets.find(({ id }) => id === target)?.label ?? target);
  const visible = threads.filter(
    (thread) =>
      (author === 'all' || author === thread.author) &&
      (status === 'all' || thread.resolved === (status === 'resolved')),
  );
  const opened = threads.find(({ id }) => id === openId);
  const findings = report?.findings ?? [];

  const marks: Mark[] = targets.flatMap((target) => {
    const shown = layers.comments
      ? threads.filter(
          (thread) => thread.target === target.id && (layers.resolved || !thread.resolved),
        )
      : [];
    const reasons = layers.findings
      ? findings.filter((finding) => finding.target === target.id).map(({ reason }) => reason)
      : [];
    if (!shown.length && !reasons.length) return [];
    return [
      {
        target: target.id,
        label: target.label,
        comment: shown.length ? { open: shown.some(({ resolved }) => !resolved) } : null,
        findings: reasons,
        active: opened?.target === target.id || findings[activeFinding]?.target === target.id,
      },
    ];
  });

  const commentable = selected !== null && targets.some(({ id }) => id === selected);
  /** The page first, then the parts in their order; a part shows when it has comments or one is being written on it. */
  const groups = [PAGE, ...targets.map(({ id }) => id)]
    .map((id) => ({ id, threads: visible.filter((thread) => thread.target === id) }))
    .filter(({ id, threads }) => id === PAGE || threads.length > 0 || drafting === id);

  /** Brings a group to the top of the list in the shell's motion; the list's own watching stays quiet meanwhile. */
  const scrollTo = (target: string) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const body = list?.closest<HTMLElement>('.shell-inspector-body');
        const group = list?.querySelector<HTMLElement>(`[data-group="${CSS.escape(target)}"]`);
        if (!body || !group) return;
        current.current = target;
        const top =
          group.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
        body.scrollTo({
          top: top - parseFloat(getComputedStyle(body).scrollPaddingTop),
          behavior: reduced() ? 'auto' : 'smooth',
        });
      }),
    );
  const focusField = (selector: string) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        list?.querySelector<HTMLElement>(`${selector} textarea`)?.focus(),
      ),
    );

  // Scrolling the list makes the group at its top the Workspace's focus: the part is shown and chosen there.
  useEffect(() => {
    const body = list?.closest<HTMLElement>('.shell-inspector-body');
    if (!list || !body) return;
    let frame = 0;
    const watch = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (performance.now() - moved.current > 800) return;
        const top =
          body.getBoundingClientRect().top + parseFloat(getComputedStyle(body).scrollPaddingTop);
        let at = PAGE;
        for (const group of list.querySelectorAll<HTMLElement>('[data-group]'))
          if (group.getBoundingClientRect().top - top <= group.offsetHeight / 2)
            at = group.dataset.group!;
        if (at === current.current) return;
        current.current = at;
        if (at !== PAGE) revealRef.current(at);
      });
    };
    // The head (summary and filter) stays at the top; a group snaps below it, and the last one can still reach it.
    const head = list.parentElement?.querySelector<HTMLElement>('.ui-comment-head');
    const measure = () => {
      const room = (head?.offsetHeight ?? 0) + parseFloat(getComputedStyle(list).rowGap || '0');
      body.style.scrollPaddingTop = `${room}px`;
      const last = list.lastElementChild as HTMLElement | null;
      list.style.paddingBottom = `${Math.max(0, body.clientHeight - room - (last?.offsetHeight ?? 0))}px`;
    };
    const resize = new ResizeObserver(measure);
    resize.observe(body);
    resize.observe(list);
    if (head) resize.observe(head);
    measure();
    const move = () => (moved.current = performance.now());
    const keys = (event: KeyboardEvent) => {
      if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(event.key))
        if (event.target === body) move();
    };
    body.addEventListener('scroll', watch, { passive: true });
    body.addEventListener('wheel', move, { passive: true });
    body.addEventListener('touchmove', move, { passive: true });
    body.addEventListener('keydown', keys);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      body.removeEventListener('scroll', watch);
      body.removeEventListener('wheel', move);
      body.removeEventListener('touchmove', move);
      body.removeEventListener('keydown', keys);
    };
  }, [list]);

  // A press anywhere outside the open thread folds it again, with its replies; so does Escape inside it.
  useEffect(() => {
    if (!openId) return;
    const fold = (event: Event) => {
      const thread = list?.querySelector(`[data-thread="${CSS.escape(openId)}"]`);
      const target = event.target as Element;
      // Another comment's press opens it in place of this one; folding first would move it away under the pointer.
      if (
        thread?.contains(target) ||
        target.closest?.('.ui-bubble-text, .lab-flow-head, .ui-popover')
      )
        return;
      setOpenId('');
    };
    document.addEventListener('pointerdown', fold, true);
    return () => document.removeEventListener('pointerdown', fold, true);
  }, [openId, list]);

  const unfold = (thread: Thread) => {
    setOpenId(thread.id);
    setDrafting(null);
    setText('');
    current.current = thread.target;
    if (thread.target !== PAGE) reveal(thread.target);
    if (!thread.resolved) focusField(`[data-thread="${CSS.escape(thread.id)}"]`);
  };
  /** The check at a thread's corner: resolving folds it and lowers its contrast; pressing it again reopens. */
  const resolve = (thread: Thread) => {
    setThreads((previous) =>
      previous.map((item) =>
        item.id === thread.id ? { ...item, resolved: !item.resolved } : item,
      ),
    );
    if (!thread.resolved) setOpenId('');
  };

  /** A press on a mark goes to its comments in the whole list, or to its finding when it has no comment shown. */
  function openMark(target: string) {
    const mark = marks.find((entry) => entry.target === target);
    const entries = threads.filter((thread) => thread.target === target);
    if (mark?.comment && entries.length) {
      setStatus('all');
      setAuthor('all');
      const thread = entries.find(({ resolved }) => !resolved) ?? entries[0]!;
      setOpenId(thread.id);
      setDrafting(null);
      setText('');
      reveal(target);
      open('comments');
      scrollTo(target);
    } else if (mark?.findings.length) {
      setActiveFinding(findings.findIndex((finding) => finding.target === target));
      reveal(target);
      open('findings');
    }
  }

  /** What "Add" and "Move to" point at: the current selection, or the page when nothing that can carry a comment is chosen. */
  const here = commentable ? selected! : PAGE;

  function startComment(target: string = here) {
    setOpenId('');
    setText('');
    setDrafting(target);
    open('comments');
    scrollTo(target);
    focusField('.ui-comment-draft');
  }

  /** A reply goes into its thread; the thread's own field holds the words until they are sent. */
  function reply(thread: Thread, value: string) {
    const message = { id: `reply-${++nextId.current}`, author: ME, text: value, at: now() };
    setThreads((previous) =>
      previous.map((item) =>
        item.id === thread.id ? { ...item, replies: [...item.replies, message] } : item,
      ),
    );
  }

  /** A new comment on the part being written on. */
  function send() {
    const value = text.trim();
    if (!value || !drafting) return;
    const thread: Thread = {
      id: `comment-${++nextId.current}`,
      target: drafting,
      author: ME,
      text: value,
      at: now(),
      resolved: false,
      replies: [],
    };
    setThreads((previous) => [...previous, thread]);
    setStatus('all');
    setAuthor('all');
    setDrafting(null);
    setText('');
  }

  function change(next: readonly Thread[], message: string) {
    setUndo({ message, threads });
    setThreads(next);
  }
  const remove = (thread: Thread) => {
    setOpenId('');
    change(
      threads.filter(({ id }) => id !== thread.id),
      'Comment deleted',
    );
  };
  /** Unfolding a comment chooses its part, so the menu names every place it can move to: the page and each part. */
  const move = (thread: Thread, target: string) => {
    change(
      threads.map((item) => (item.id === thread.id ? { ...item, target } : item)),
      `Comment moved to ${target === PAGE ? 'the page' : labelFor(target)}`,
    );
    scrollTo(target);
  };

  function runChecks() {
    setActiveFinding(-1);
    setReport({
      findings: check(),
      at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      version,
    });
  }

  const peekActions: PeekAction[] = [
    {
      id: 'review-marks',
      label: 'Review marks',
      icon: 'eye',
      group: 'review',
      run: () => {},
      choices: [
        { id: 'comments', label: 'Comments', checked: layers.comments },
        { id: 'resolved', label: 'Resolved comments', checked: layers.resolved },
        { id: 'findings', label: 'Findings', checked: layers.findings },
      ].map((choice) => ({
        ...choice,
        onChange: (on: boolean) => setLayers((previous) => ({ ...previous, [choice.id]: on })),
      })),
    },
  ];

  const filters = [
    {
      label: 'Show',
      value: status,
      onChange: setStatus,
      options: [
        { id: 'all', label: 'All threads' },
        { id: 'open', label: 'Open' },
        { id: 'resolved', label: 'Resolved' },
      ],
    },
    {
      label: 'People',
      value: author,
      onChange: setAuthor,
      options: [{ id: 'all', label: 'Everyone' }, ...PEOPLE],
    },
  ];
  const summary = [
    status === 'all' ? 'All threads' : status === 'open' ? 'Open threads' : 'Resolved threads',
    author === 'all' ? 'everyone' : nameOf(author),
  ].join(' · ');

  const ThreadPart = flow ? FlowThread : CommentThread;
  const moveTargets = [{ id: PAGE, label: 'The page' }, ...targets];
  const commentList = (
    <CommentList
      summary={summary}
      addLabel={`Add comment on ${labelFor(here)}`}
      onAdd={() => startComment()}
      filterLabel="Filter comments"
      filtering={filtering}
      onFilter={setFiltering}
      filtered={status !== 'all' || author !== 'all'}
      filters={filters}
      listRef={setList}
    >
      {groups.map((group) => (
        <CommentGroup
          key={group.id}
          id={group.id}
          label={labelFor(group.id)}
          kind={group.id === PAGE ? 'Page' : kind}
          groupLabel={`Comments on ${labelFor(group.id)}`}
          threadsLabel={`Threads on ${labelFor(group.id)}`}
          draft={
            drafting === group.id && (
              <CommentComposer
                label={`Comment on ${labelFor(group.id)}`}
                value={text}
                onChange={setText}
                onSend={send}
                onCancel={() => setDrafting(null)}
                sendLabel="Send"
              />
            )
          }
        >
          {group.threads.length > 0 &&
            group.threads.map((thread) => (
              <ThreadPart
                key={thread.id}
                thread={thread}
                me={ME}
                name={nameOf}
                open={thread.id === openId}
                onOpen={() => unfold(thread)}
                onClose={() => setOpenId('')}
                onResolve={() => resolve(thread)}
                onReply={(value) => reply(thread, value)}
                onDelete={() => remove(thread)}
                onMove={(target) => move(thread, target)}
                moveTargets={moveTargets}
                labels={THREAD_WORDS}
              />
            ))}
        </CommentGroup>
      ))}
    </CommentList>
  );

  const commentsBody = flow ? <div className="lab-flow">{commentList}</div> : commentList;

  const findingsBody = (
    <div className="lab-review-findings">
      <p className="lab-review-status" aria-live="polite">
        {!report
          ? 'Not checked'
          : findings.length
            ? `${findings.length} ${findings.length === 1 ? 'finding' : 'findings'} · checked at ${report.at}`
            : `No findings · checked at ${report.at}`}
      </p>
      {report && report.version !== version && (
        <p className="lab-review-status">The content changed since the last check.</p>
      )}
      {findings.length > 0 && (
        <div className="lab-review-finding-list" role="group" aria-label="Findings">
          {findings.map((finding, index) => (
            <Button
              key={index}
              variant={index === activeFinding ? 'solid' : 'ghost'}
              aria-pressed={index === activeFinding}
              onPress={() => {
                setActiveFinding(index);
                reveal(finding.target);
              }}
            >
              <span>
                <strong>{finding.reason}</strong>
                <small>{labelFor(finding.target)}</small>
              </span>
            </Button>
          ))}
        </div>
      )}
      <Button onPress={runChecks}>
        <Icon name="checks" /> {report ? 'Run checks again' : 'Run checks'}
      </Button>
      {onAudit && (
        <Button variant="text" onPress={onAudit}>
          <Icon name="report" /> Open audit
        </Button>
      )}
    </div>
  );

  const feedback = undo && (
    <Toast
      actionLabel="Undo"
      onAction={() => {
        setThreads(undo.threads);
        setUndo(null);
      }}
      dismissLabel="Dismiss"
      onDismiss={() => setUndo(null)}
    >
      {undo.message}
    </Toast>
  );

  return {
    feedback,
    marks,
    openMark,
    peekActions,
    commentsBody,
    findingsBody,
    report,
    findings,
    runChecks,
    labelFor,
    /** Shows one finding in its place and in the Findings section (from the Audit Stage). */
    focusFinding: (index: number) => {
      const finding = findings[index];
      if (!finding) return;
      setActiveFinding(index);
      reveal(finding.target);
      open('findings');
    },
    sections: [
      { id: 'comments', label: 'Comments', icon: 'message-circle' as const, body: commentsBody },
      { id: 'findings', label: 'Findings', icon: 'alert-triangle' as const, body: findingsBody },
    ],
  };
}

export type Review = ReturnType<typeof useReview>;

/** The package's pin with the Lab's words. */
export function ReviewPin(props: Omit<Parameters<typeof PinOf>[0], 'labels'>) {
  return <PinOf {...props} labels={PIN_WORDS} />;
}

type Place = { pin: CSSProperties; line?: CSSProperties };

/**
 * The marks over a Workspace's surface, outside its editable content. `find` returns a target's element inside the scrolling box
 * that holds the layer; `place` turns it into where the pin (and a finding's line, where the surface does not draw one) stand,
 * relative to the box's content. The layer measures again when the box changes size or content, since a surface lays itself out.
 */
export function ReviewOverlay({
  review,
  find,
  place,
  className,
}: {
  review: Review;
  find: (box: HTMLElement, target: string) => HTMLElement | null;
  place: (element: HTMLElement, frame: { top: number; left: number }) => Place | null;
  className?: string;
}) {
  // The layer's own element: a parent's ref is attached only after this component's layout effects.
  const layer = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Record<string, Place>>({});
  const [tick, setTick] = useState(0);
  useLayoutEffect(() => {
    const box = layer.current?.parentElement;
    if (!box || typeof ResizeObserver === 'undefined') return;
    // Measured once per frame, after the surface has laid itself out and restored its selection, never in between.
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setTick((value) => value + 1));
    };
    const resize = new ResizeObserver(measure);
    resize.observe(box);
    const content = new MutationObserver(measure);
    content.observe(box, { childList: true, subtree: true, characterData: true });
    // A surface that scrolls inside the box (the Timeline) moves its targets too.
    box.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      content.disconnect();
      box.removeEventListener('scroll', measure, true);
    };
  }, []);
  useLayoutEffect(() => {
    const box = layer.current?.parentElement;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const frame = { top: rect.top - box.scrollTop, left: rect.left - box.scrollLeft };
    const next: Record<string, Place> = {};
    for (const { target } of review.marks) {
      const element = find(box, target);
      const spot = element && place(element, frame);
      if (spot) next[target] = spot;
    }
    if (JSON.stringify(next) !== JSON.stringify(places)) setPlaces(next);
  });
  return (
    <div className={`lab-review-overlay ${className ?? ''}`} ref={layer} data-tick={tick}>
      {review.marks.map((mark) => {
        const spot = places[mark.target];
        if (!spot) return null;
        return (
          <div key={mark.target}>
            {spot.line && mark.findings.length > 0 && (
              <FindingMark className="lab-review-line" style={spot.line} />
            )}
            <ReviewPin
              mark={mark}
              line={false}
              style={spot.pin}
              onOpen={() => review.openMark(mark.target)}
            />
          </div>
        );
      })}
    </div>
  );
}
