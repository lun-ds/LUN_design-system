import { useState } from 'react';
import {
  Button,
  CommentComposer,
  CommentGroup,
  CommentList,
  CommentThread,
  IconButton,
  JobQueue,
  OrientationCube,
  PageStack,
  PersonRow,
  ProgressRing,
  ReviewPin,
  SegmentText,
  ShortcutField,
  ValueList,
  type JobItem,
  type ReviewMark,
  type ReviewThread,
  type ValueKind,
} from '../../packages/ui/src';

// PS1, PS2: the people row, the list of choices with a value each, the shortcut field. The page keeps the state, as a product would.
const PEOPLE = [
  { id: 'maya', name: 'Maya Laurent', role: 'Reviewer' },
  { id: 'jonas', name: 'Jonas Weber', role: 'Translator' },
  { id: 'ines', name: 'Inés Alvarez' },
];

export function PersonRowDemo() {
  const [person, setPerson] = useState('maya');
  return (
    <div className="stage-detail-list" style={{ width: 240 }} role="group" aria-label="People">
      {PEOPLE.map((entry) => (
        <PersonRow
          key={entry.id}
          name={entry.name}
          role={entry.role}
          selected={entry.id === person}
          onPress={() => setPerson(entry.id)}
        />
      ))}
    </div>
  );
}

const KINDS: readonly ValueKind[] = [
  { id: 'english', label: 'English', options: ['Native', 'Advanced', 'Basic'] },
  { id: 'french', label: 'French', options: ['Native', 'Advanced', 'Basic'] },
  { id: 'german', label: 'German', options: ['Native', 'Advanced', 'Basic'] },
];

export function ValueListDemo({ full = false }: { full?: boolean }) {
  const [values, setValues] = useState<Record<string, string>>(
    full
      ? { english: 'Native', french: 'Advanced', german: 'Basic' }
      : { english: 'Native', french: 'Advanced' },
  );
  return (
    <div className="value-list-demo">
      <ValueList
        label="Languages"
        kinds={KINDS}
        values={values}
        onChange={setValues}
        addLabel="Add language"
        removeLabel={(kind) => `Remove ${kind}`}
      />
      <output data-count={Object.keys(values).length} className="ui-visually-hidden">
        {Object.keys(values).length} languages
      </output>
    </div>
  );
}

const TAKEN: Record<string, string> = { 'Cmd+K': 'Open the Anchor' };

export function ShortcutDemo({
  start = 'S',
  refused = false,
}: {
  start?: string;
  refused?: boolean;
}) {
  const [value, setValue] = useState(start);
  const [conflict, setConflict] = useState<{ key: string; command: string } | undefined>(
    refused ? { key: 'Cmd+K', command: TAKEN['Cmd+K']! } : undefined,
  );
  return (
    <ShortcutField
      label="Split clip"
      value={value}
      defaultValue="S"
      conflict={conflict}
      onChange={(key) => {
        if (TAKEN[key]) setConflict({ key, command: TAKEN[key]! });
        else {
          setConflict(undefined);
          setValue(key);
        }
      }}
      labels={{
        recording: 'Press keys',
        change: (name, now) => `Change shortcut for ${name}, now ${now}`,
        press: (name) => `Press the new shortcut for ${name}`,
        restore: 'Restore default',
        conflict: (key, command) => `${key} already runs “${command}”`,
        stays: (now) => `The shortcut stays ${now}.`,
      }}
    />
  );
}

// BJ1, LP2: the progress ring and the job queue.
export function RingDemo() {
  return (
    <div style={{ display: 'flex', gap: 'var(--gap-group)', alignItems: 'center' }}>
      {[0, 35, 72, 100].map((value) => (
        <div
          key={value}
          style={{ width: 'var(--control-height)', height: 'var(--control-height)' }}
        >
          <ProgressRing value={value} label={`Export ${value}%`} valueText={`${value}%`} />
        </div>
      ))}
      <div style={{ width: 'var(--control-height)', height: 'var(--control-height)' }}>
        <ProgressRing value={null} label="Export" valueText="Running" />
      </div>
    </div>
  );
}

const JOBS: JobItem[] = [
  {
    id: 'a',
    icon: 'file-description',
    name: 'Harbor briefing',
    detail: 'Export PDF · Documents / Reports',
    time: 'Started 14:02 · About 3 min left',
    state: 'running',
    value: 72,
    valueText: '72%',
  },
  {
    id: 'b',
    icon: 'movie',
    name: 'Harbor b-roll',
    detail: 'Render H.264 · Media / Footage',
    time: 'Failed 13:41 · The disk is full',
    state: 'failed',
    value: 38,
    valueText: 'Failed at 38%',
  },
  {
    id: 'c',
    icon: 'language',
    name: 'Subtitles',
    detail: 'Translate · German',
    time: 'Started 14:05 · Running',
    state: 'running',
    value: null,
    valueText: 'Running',
  },
  {
    id: 'd',
    icon: 'table',
    name: 'Glossary',
    detail: 'Import · Terms',
    time: 'Finished 13:58',
    state: 'done',
    value: 100,
    valueText: '100%',
  },
];

export function JobQueueDemo() {
  return (
    <JobQueue
      label="Jobs"
      jobs={JOBS}
      progressLabel={(job) => `${job.name} progress`}
      renderAction={(job) =>
        job.state === 'done' ? (
          <Button aria-label={`Open ${job.name}`}>Open</Button>
        ) : job.state === 'failed' ? (
          <Button aria-label={`Retry ${job.name}`}>Retry</Button>
        ) : (
          <IconButton icon="x" label={`Cancel ${job.name}`} variant="text" />
        )
      }
    />
  );
}

// LUN-12.48 to 12.50: the review layer's parts. The page keeps the state, as a host would.
const NAMES: Record<string, string> = { maya: 'Maya Laurent', elliot: 'Elliot Park' };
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
const START: ReviewThread[] = [
  {
    id: 't1',
    target: 'p1',
    author: 'elliot',
    text: 'The second sentence promises more than the data shows. Can we soften it?',
    at: '10:12',
    resolved: false,
    replies: [{ id: 'r1', author: 'maya', text: 'Yes, I will add the range.', at: '10:20' }],
  },
  {
    id: 't2',
    target: 'p1',
    author: 'maya',
    text: 'Check the unit in the table.',
    at: '10:31',
    resolved: false,
    replies: [],
  },
  {
    id: 't3',
    target: 'p1',
    author: 'elliot',
    text: 'Typo in the title.',
    at: '09:50',
    resolved: true,
    replies: [],
  },
];

export function ThreadsDemo() {
  const [threads, setThreads] = useState(START);
  const [open, setOpen] = useState('t1');
  return (
    <div className="ui-threads" role="list" aria-label="Threads" style={{ maxWidth: 360 }}>
      {threads.map((thread) => (
        <CommentThread
          key={thread.id}
          thread={thread}
          me="maya"
          name={(who) => NAMES[who] ?? who}
          open={thread.id === open}
          onOpen={() => setOpen(thread.id)}
          onClose={() => setOpen('')}
          onResolve={() =>
            setThreads(
              threads.map((t) => (t.id === thread.id ? { ...t, resolved: !t.resolved } : t)),
            )
          }
          onReply={(text) =>
            setThreads(
              threads.map((t) =>
                t.id === thread.id
                  ? {
                      ...t,
                      replies: [
                        ...t.replies,
                        { id: `r${t.replies.length + 9}`, author: 'maya', text },
                      ],
                    }
                  : t,
              ),
            )
          }
          onDelete={() => setThreads(threads.filter((t) => t.id !== thread.id))}
          onMove={() => undefined}
          moveTargets={[
            { id: 'page', label: 'The page' },
            { id: 'p2', label: 'Paragraph 2' },
          ]}
          labels={THREAD_WORDS}
        />
      ))}
    </div>
  );
}

export function CommentListDemo() {
  const [status, setStatus] = useState('all');
  const [filtering, setFiltering] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [text, setText] = useState('');
  const shown = START.filter((t) => status === 'all' || t.resolved === (status === 'resolved'));
  return (
    <div style={{ maxWidth: 360 }}>
      <CommentList
        summary={`${status === 'all' ? 'All threads' : status === 'open' ? 'Open threads' : 'Resolved threads'} · everyone`}
        addLabel="Add comment on Paragraph 1"
        onAdd={() => setDrafting(true)}
        filterLabel="Filter comments"
        filtering={filtering}
        onFilter={setFiltering}
        filtered={status !== 'all'}
        filters={[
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
        ]}
      >
        <CommentGroup
          id="page"
          label="Harbor briefing"
          kind="Page"
          groupLabel="Comments on Harbor briefing"
          threadsLabel="Threads on Harbor briefing"
        />
        <CommentGroup
          id="p1"
          label="Paragraph 1"
          kind="Paragraph"
          groupLabel="Comments on Paragraph 1"
          threadsLabel="Threads on Paragraph 1"
          draft={
            drafting && (
              <CommentComposer
                label="Comment on Paragraph 1"
                value={text}
                onChange={setText}
                onSend={() => setDrafting(false)}
                onCancel={() => setDrafting(false)}
                sendLabel="Send"
              />
            )
          }
        >
          {shown.map((thread) => (
            <CommentThread
              key={thread.id}
              thread={thread}
              me="maya"
              name={(who) => NAMES[who] ?? who}
              open={false}
              onOpen={() => undefined}
              onClose={() => undefined}
              onResolve={() => undefined}
              labels={THREAD_WORDS}
            />
          ))}
        </CommentGroup>
      </CommentList>
    </div>
  );
}

const PIN_WORDS = {
  comments: (target: string) => `Comments on ${target}`,
  findings: (target: string, reasons: readonly string[]) =>
    `${reasons.length === 1 ? 'Finding' : 'Findings'} on ${target}: ${reasons.join('; ')}`,
};
const MARKS: ReviewMark[] = [
  { target: 'a', label: 'Paragraph 1', comment: { open: true }, findings: [], active: false },
  { target: 'b', label: 'Paragraph 2', comment: { open: true }, findings: [], active: true },
  { target: 'c', label: 'Paragraph 3', comment: { open: false }, findings: [], active: false },
  {
    target: 'd',
    label: 'Paragraph 4',
    comment: null,
    findings: ['Missing translation'],
    active: false,
  },
  {
    target: 'e',
    label: 'Paragraph 5',
    comment: { open: true },
    findings: ['Number differs'],
    active: false,
  },
];

export function PinsDemo() {
  return (
    <div style={{ display: 'flex', gap: 'var(--gap-group)', alignItems: 'flex-start' }}>
      {MARKS.map((mark) => (
        <div
          key={mark.target}
          style={{
            position: 'relative',
            width: 'var(--control-height)',
            height: 'var(--control-height)',
          }}
        >
          <ReviewPin
            mark={mark}
            onOpen={() => undefined}
            labels={PIN_WORDS}
            style={{ position: 'relative' }}
          />
        </div>
      ))}
    </div>
  );
}

// LUN-12.51: the orientation cube. The page keeps the camera, as a host would.
const FACE_VIEWS: Record<string, [number, number]> = {
  iso: [0.7, 0.48],
  front: [0, 0],
  back: [Math.PI, 0],
  top: [0, Math.PI / 2],
  bottom: [0, -Math.PI / 2],
  left: [Math.PI / 2, 0],
  right: [-Math.PI / 2, 0],
};

export function CubeDemo() {
  const [camera, setCamera] = useState({ yaw: 0.7, pitch: 0.48 });
  const [aligned, setAligned] = useState('iso');
  return (
    <div style={{ display: 'flex', gap: 'var(--gap-group)', alignItems: 'flex-start' }}>
      <OrientationCube
        yaw={camera.yaw}
        pitch={camera.pitch}
        onOrbit={(yaw, pitch) => setCamera({ yaw, pitch })}
        onAlign={(face) => {
          setAligned(face);
          const [yaw, pitch] = FACE_VIEWS[face]!;
          setCamera({ yaw, pitch });
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            setCamera((c) => ({ ...c, yaw: c.yaw + 0.12 }));
          }
        }}
        labels={{
          name: 'Orientation cube',
          description:
            'Arrow keys orbit. Enter selects the nearest face. Home returns to isometric.',
          hint: 'Click a face to align the view. Drag to orbit.',
          faces: {
            front: 'Front',
            back: 'Back',
            top: 'Top',
            bottom: 'Bottom',
            left: 'Left',
            right: 'Right',
          },
        }}
      />
      <output data-aligned={aligned} className="ui-visually-hidden">
        {aligned}
      </output>
    </div>
  );
}

// LUN-12.52, LUN-12.53: a stack of A4 pages and text chosen by its sentences.
const SENTENCES = [
  { id: 's1', text: 'We arrived at the harbour before sunrise.' },
  { id: 's2', text: 'The crew was already loading the nets.' },
  { id: 's3', text: 'Dr. Weber waved from the quay.', lang: 'en' },
];
const PAGE_WORDS = {
  pages: 'Pages',
  page: (n: number) => `Page ${n}`,
  open: (n: number) => `Open page ${n}`,
};

export function PageStackDemo({ overview = false }: { overview?: boolean }) {
  const [opened, setOpened] = useState(0);
  const pages = [
    <>
      <h2>Harbor briefing</h2>
      <p>The crew meets at the east quay before departure.</p>
    </>,
    <p>Second page: the route, the weather, the people on board.</p>,
    <p>Third page: what to do when the wind turns.</p>,
  ];
  return (
    <div style={{ width: 'min(100%, 560px)' }}>
      <PageStack pages={pages} overview={overview} onPage={setOpened} labels={PAGE_WORDS} />
      <output data-opened={opened} className="ui-visually-hidden">
        {opened}
      </output>
    </div>
  );
}

export function SegmentTextDemo() {
  const [selected, setSelected] = useState<string | null>('s2');
  const [word, setWord] = useState('');
  return (
    <div style={{ maxWidth: 420 }}>
      <p style={{ margin: 0 }}>
        <SegmentText
          segments={SENTENCES}
          selected={selected}
          onSelect={(id) => {
            setSelected(id);
            setWord('');
          }}
          onWord={(_, chosen) => setWord(chosen.word)}
        />
      </p>
      <output data-selected={selected ?? ''} data-word={word} className="ui-visually-hidden">
        {selected} {word}
      </output>
    </div>
  );
}
