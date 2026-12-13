import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { flushSync } from 'react-dom';
import {
  Button,
  CategoryDot,
  EmptyState,
  Icon,
  IconButton,
  Pending,
  SegmentedControl,
  Splitter,
  StageDetail,
  StageFrame,
  TabPanel,
  Tabs,
  Toast,
  useAnchorSearch,
  useInspectorPane,
  type Category,
  type IconName,
} from '@lun-ds/ui';
import { Button as AriaButton } from 'react-aria-components';
import { AskBar, disclose, parse, type AskGroup, type AskRow, type Sign } from './lab-ask-bar';
import { Choice } from './lab-bench';
import { ME, PEOPLE } from './lab-review';
import { LabShell } from './lab-shell';

/*
 * The Anchor as the entry to work with an assistant: a proposal of the Lab, not a rule and not a part of the package
 * (docs/OPEN.md). Three places, a few chats and stand-in answers; the four choices of the Lab's control are the open questions.
 *
 * - Plain text searches the place, as today; the last row asks the assistant instead.
 * - `/` lists the commands of the place, `@` lists who can be addressed: the assistant, or a person, who gets a comment.
 * - A chat belongs to a place or to none. Choosing a chat of another place goes there. The bar says what is searched, not what is read.
 * - The assistant prepares a change; the person commits it in the Peek (LUN-12.6). A long run is a job in the Rail (LUN-12.47).
 */

type PlaceId = 'home' | 'atlas' | 'tower';
type Place = {
  id: PlaceId;
  name: string;
  icon: IconName;
  category: Category;
  text: readonly string[];
};
const PLACES: readonly Place[] = [
  {
    id: 'home',
    name: 'Harbor operations',
    icon: 'building-warehouse',
    category: 'system',
    text: [],
  },
  {
    id: 'atlas',
    name: 'Atlas',
    icon: 'file-text',
    category: 'work',
    text: [
      'The harbor has eleven berths. Nine take container ships, and two are kept for bulk carriers.',
      'The eastern quay was rebuilt in 2024. The work took fourteen months and closed two berths for most of that time. It ended one month late.',
      'Eleven berths are in use today. The tower plans every arrival a day ahead.',
    ],
  },
  {
    id: 'tower',
    name: 'Tower interview',
    icon: 'microphone',
    category: 'media',
    text: [
      'The controller has worked in the tower for twelve years.',
      '“On the night shift you hear the harbor more than you see it.”',
      '“After midnight two of us plan the berths for the whole next day.”',
    ],
  },
];
const placeOf = (id: PlaceId) => PLACES.find((place) => place.id === id)!;

/** What a person sent along with a question. */
type Sent = { place: PlaceId } | { paragraph: number };
type ChangeState = 'waiting' | 'applied' | 'discarded' | 'replaced';
/** A change the assistant prepared; it is committed in the Peek, never in the chat (LUN-12.6). */
type Change = { id: number; place: PlaceId; index: number; before: string; after: string };
type Entry = {
  /** Who wrote, where it is not the person signed in. */
  from?: string;
  at: string;
  ask: string;
  sent?: readonly Sent[];
  /** Null while the answer is on its way; left out where nobody was asked: a word from one person to another. */
  answer?: string | null;
  /** The paragraphs read for the answer, by index. The answer cites one as `[2]`. */
  sources?: readonly number[];
  change?: Change & { state: ChangeState };
  file?: { name: string; about: string };
  /** The assistant asks back: what can be answered with. */
  options?: readonly string[];
  /** Why there is no answer. */
  failed?: string;
  /** A long run: a job of the Rail while it has no answer. */
  long?: boolean;
  /** How it was asked, said at the answer when it was not left to Auto. */
  by?: string;
};
type Chat = { id: string; title: string; place: PlaceId | null; entries: readonly Entry[] };
const SEED: readonly Chat[] = [
  {
    id: 'seed-atlas',
    title: 'Berth figures',
    place: 'atlas',
    entries: [
      {
        at: '08:58',
        ask: 'Which quay was rebuilt?',
        sent: [{ place: 'atlas' }],
        answer: 'Lab stand-in answer. The eastern one, see [2].',
        sources: [1],
      },
      {
        at: '09:12',
        ask: 'Where do the berth figures come from?',
        sent: [{ place: 'atlas' }, { paragraph: 0 }],
        answer:
          'Lab stand-in answer. The figure of eleven berths stands in [1] and is repeated in [3]; neither names a source.',
        sources: [0, 2],
      },
      {
        at: '09:14',
        ask: 'And the two for bulk carriers?',
        sent: [{ place: 'atlas' }],
        answer: 'Lab stand-in answer. Only [1] names them.',
        sources: [0],
      },
    ],
  },
  {
    id: 'seed-quay',
    title: 'Quay works',
    place: 'atlas',
    entries: [
      {
        at: '10:03',
        ask: 'How long was the quay closed?',
        sent: [{ place: 'atlas' }],
        answer: 'Lab stand-in answer. [2] gives fourteen months.',
        sources: [1],
      },
      {
        at: '10:05',
        ask: 'Tighten paragraph 2.',
        sent: [{ paragraph: 1 }],
        answer: 'Lab stand-in answer. The last sentence can go.',
        change: {
          id: -1,
          place: 'atlas',
          index: 1,
          before: PLACES[1].text[1],
          after: PLACES[1].text[1].split('. ').slice(0, 2).join('. ') + '.',
          state: 'discarded',
        },
      },
    ],
  },
  {
    id: 'seed-arrivals',
    title: 'Arrival plan',
    place: 'atlas',
    entries: [
      {
        at: '11:20',
        ask: 'Plan the arrivals.',
        sent: [{ place: 'atlas' }],
        answer: 'Lab stand-in answer. For which day?',
        options: ['Today', 'Tomorrow', 'Next week'],
      },
    ],
  },
  {
    id: 'seed-bulk',
    title: 'Bulk carriers',
    place: 'atlas',
    entries: [
      {
        at: '13:41',
        ask: 'Export the berth list.',
        sent: [{ place: 'atlas' }],
        answer: 'Lab stand-in answer. The berth list is ready as a file.',
        file: { name: 'berths.csv', about: '11 rows. Lab stand-in: no file is made.' },
      },
      {
        at: '13:43',
        ask: 'Check the tide table.',
        sent: [{ place: 'atlas' }],
        answer: '',
        failed: 'The tide table is not part of the context.',
      },
    ],
  },
  {
    id: 'seed-elliot',
    title: 'With Elliot',
    place: 'atlas',
    entries: [
      {
        from: 'elliot',
        at: '14:02',
        ask: 'Do the fourteen months include the weekends?',
        sent: [{ paragraph: 1 }],
        answer: 'Lab stand-in answer. [2] does not say.',
        sources: [1],
      },
      { at: '14:05', ask: 'I will ask the tower tomorrow, Elliot.' },
    ],
  },
  {
    id: 'seed-tower',
    title: 'Night shift quotes',
    place: 'tower',
    entries: [
      {
        at: '15:30',
        ask: 'Which quotes are about the night shift?',
        sent: [{ place: 'tower' }],
        answer: 'Lab stand-in answer. [2] and [3] quote the controller on the night shift.',
        sources: [1, 2],
      },
    ],
  },
  {
    id: 'seed-free',
    title: 'Export names',
    place: null,
    entries: [
      {
        at: '08:47',
        ask: 'How should export files be named?',
        answer: 'Lab stand-in answer. Nothing was read: this chat has no context.',
      },
    ],
  },
];

type Reply = Pick<Entry, 'sources' | 'file' | 'options' | 'failed' | 'long'> & {
  answer: string;
  change?: string;
};
const cites = (list: readonly number[]) => list.map((index) => `[${index + 1}]`).join(' and ');
/** The Lab's stand-in for an assistant: a few fixed cases, chosen by a word of the question. */
function replyTo(ask: string, place: Place | null, marked: readonly number[]): Reply {
  if (!place)
    return {
      answer: `Lab stand-in answer to “${ask}”. Nothing was read: this chat has no context.`,
    };
  if (/shorten|tighten|rewrite/i.test(ask))
    return {
      answer:
        'Paragraph 2 can lose its last sentence. The change is shown in the document; apply or discard it in the Peek.',
      sources: [1],
      change: place.text[1].split('. ').slice(0, 2).join('. ') + '.',
    };
  if (/^plan\b/i.test(ask))
    return {
      answer: 'Lab stand-in answer. For which day?',
      options: ['Today', 'Tomorrow', 'Next week'],
    };
  if (/\btide\b|\bfail\b/i.test(ask))
    return { answer: '', failed: 'The tide table is not part of the context.' };
  if (/^export\b/i.test(ask))
    return {
      answer: 'Lab stand-in answer. The berth list is ready as a file.',
      file: { name: 'berths.csv', about: '11 rows. Lab stand-in: no file is made.' },
    };
  if (/whole|all|every/i.test(ask))
    return {
      answer: `Lab stand-in summary of ${place.name}: three paragraphs read.`,
      sources: [0, 1, 2],
      long: true,
    };
  const sources = marked.length ? marked : [0, 2];
  return {
    answer: `Lab stand-in answer to “${ask}”. Read ${cites(sources)} of ${place.name}.`,
    sources,
  };
}

type Comment = { id: number; place: PlaceId; to: string; text: string; at: string };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
const cut = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;
/** A text from a few words before what was typed, so that the find is in view. */
const around = (text: string, term: string) => {
  const at = text.toLowerCase().indexOf(term);
  return at > 24 ? `…${text.slice(text.lastIndexOf(' ', at - 16) + 1)}` : text;
};
const nameOf = (id: string) => PEOPLE.find((person) => person.id === id)?.label ?? id;
const clock = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** A chip of what goes, or went, with a question. */
const chipOf = (sent: Sent): { id: string; label: string; icon: IconName } =>
  'place' in sent
    ? { id: 'place', label: placeOf(sent.place).name, icon: placeOf(sent.place).icon }
    : { id: `para-${sent.paragraph}`, label: `Paragraph ${sent.paragraph + 1}`, icon: 'pilcrow' };

const CONVERSATION = [
  ['both', 'On the card and as a Stage'],
  ['card', 'On the card only'],
  ['stage', 'As a Stage only'],
] as const;
const SWITCH = [
  ['cell', 'By the icon cell'],
  ['character', 'By the first character only'],
  ['segment', 'By a segment'],
] as const;
const LEAVES = [
  ['focus', 'With focus'],
  ['escape', 'With Escape'],
] as const;
/** The height of the conversation on the card, in px: one for all chats, so that the tabs do not move. */
const CHAT_HEIGHT = 240;
/** What was said before: folded to two lines, or all of it. */
const EARLIER = [
  ['folded', 'Folded to two lines'],
  ['open', 'All open'],
] as const;

const PLUS = [
  ['always', 'Always there'],
  ['hover', 'Under the pointer'],
] as const;

/** Whether a row that scrolls has more to its left or to its right. */
function useMore(row: () => HTMLElement, slack: number, count: number) {
  const [over, setOver] = useState({ left: false, right: false });
  useEffect(() => {
    const element = row();
    const measure = () => {
      const left = element.scrollLeft > 1;
      const right = element.scrollLeft + element.clientWidth < element.scrollWidth - slack;
      setOver((now) => (now.left === left && now.right === right ? now : { left, right }));
    };
    // React Aria draws the items after this component, and the card opens from nothing: the sizes are watched.
    const sizes = new ResizeObserver(measure);
    sizes.observe(element);
    if (element.firstElementChild) sizes.observe(element.firstElementChild);
    element.addEventListener('scroll', measure, { passive: true });
    return () => {
      sizes.disconnect();
      element.removeEventListener('scroll', measure);
    };
  }, [count]);
  return over;
}

/**
 * The open chats as a row of tabs on the card. The chosen one can be closed; an arrow stands at a side only while more tabs lie
 * there; the plus for a new chat keeps its place at the end.
 */
function ChatTabs({
  options,
  value,
  height,
  quietPlus,
  onChange,
  onClose,
  onNew,
  onHeight,
  onField,
  children,
}: {
  options: readonly { id: string; label: string }[];
  value: string;
  height: number;
  quietPlus: boolean;
  onChange: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
  onHeight: (height: number) => void;
  /** A press with the pointer goes back to the field. */
  onField: () => void;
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
      className="lab-ask-chats"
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
        label="Height of the conversation"
        orientation="horizontal"
        reverse
        value={height}
        min={120}
        max={CHAT_HEIGHT * 2}
        onChange={onHeight}
        onReset={() => onHeight(CHAT_HEIGHT)}
      />
      <Tabs
        label="Chats"
        options={options}
        value={value}
        onChange={onChange}
        onClose={onClose}
        closeLabel="Close"
      >
        {options.map(({ id }) => (
          <TabPanel key={id} id={id}>
            {children}
          </TabPanel>
        ))}
      </Tabs>
      {over.left && (
        <IconButton
          className="lab-ask-earlier"
          icon="chevron-left"
          label="Earlier chats"
          variant="text"
          onPress={() => step(-1)}
        />
      )}
      {over.right && (
        <IconButton
          className="lab-ask-later"
          icon="chevron-right"
          label="Later chats"
          variant="text"
          onPress={() => step(1)}
        />
      )}
      <IconButton
        className="lab-ask-plus"
        icon="plus"
        label="New chat"
        variant="text"
        onPress={() => {
          onNew();
          onField();
        }}
      />
    </div>
  );
}

const LEVELS = [
  { id: 'auto', label: 'Auto', icon: 'gauge' },
  { id: 'fast', label: 'Fast', icon: 'bolt' },
  { id: 'thorough', label: 'Thorough', icon: 'brain' },
] as const;
/** Stand-ins: the Lab has no model behind it. */
const MODELS = [
  { id: 'level', label: 'By level' },
  { id: 'a', label: 'Stand-in A' },
  { id: 'b', label: 'Stand-in B' },
  { id: 'c', label: 'Stand-in C' },
  { id: 'd', label: 'Stand-in D' },
  { id: 'e', label: 'Stand-in E' },
] as const;
type How = { level: (typeof LEVELS)[number]['id']; model: (typeof MODELS)[number]['id'] };
const AUTO: How = { level: 'auto', model: 'level' };
const levelOf = (how: How) => LEVELS.find(({ id }) => id === how.level)!;
const saidOf = (how: How) =>
  how.level === 'auto' && how.model === 'level'
    ? undefined
    : [levelOf(how).label, MODELS.find(({ id }) => id === how.model && id !== 'level')?.label]
        .filter(Boolean)
        .join(' · ');

/** A new chat starts from Auto again. */
const dropNew = (hows: Readonly<Record<string, How>>) => {
  const rest: Record<string, How> = { ...hows };
  delete rest.new;
  return rest;
};

/** One row of the choice of how: its name and the options side by side, with arrows where they do not all fit. */
function Strip({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: string; label: string; icon?: IconName }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const row = () => box.current!;
  const over = useMore(row, 1, options.length);
  // What is chosen stands in view when the row appears.
  useEffect(() => {
    const chosen = row().querySelector('[data-selected]')!.getBoundingClientRect();
    const seen = row().getBoundingClientRect();
    row().scrollLeft += chosen.left + chosen.width / 2 - seen.left - seen.width / 2;
  }, []);
  const step = (side: number) =>
    row().scrollBy({ left: side * row().clientWidth * 0.6, behavior: 'smooth' });
  return (
    <div className="lab-ask-strip">
      <span aria-hidden="true">{label}</span>
      <div
        className="lab-ask-strip-run"
        data-more-left={over.left || undefined}
        data-more-right={over.right || undefined}
      >
        <div ref={box} className="lab-ask-strip-row">
          <SegmentedControl label={label} options={options} value={value} onChange={onChange} />
        </div>
        {/* The arrow keys already walk the options, so the arrows are for the pointer. */}
        {over.left && (
          <IconButton
            className="lab-ask-earlier"
            icon="chevron-left"
            label={`${label}: earlier options`}
            variant="text"
            excludeFromTabOrder
            onPress={() => step(-1)}
          />
        )}
        {over.right && (
          <IconButton
            className="lab-ask-later"
            icon="chevron-right"
            label={`${label}: more options`}
            variant="text"
            excludeFromTabOrder
            onPress={() => step(1)}
          />
        )}
      </div>
    </div>
  );
}

const STATES: Record<ChangeState, string> = {
  waiting: 'Waiting in the Peek',
  applied: 'Applied',
  discarded: 'Discarded',
  replaced: 'Replaced',
};

/** An answer's words; a `[2]` in them is a button to that paragraph. */
function Cited({ text, onSource }: { text: string; onSource: (index: number) => void }) {
  return (
    <p>
      {text.split(/\[(\d+)\]/).map((part, at) =>
        at % 2 ? (
          <AriaButton
            key={at}
            className="lab-ask-cite"
            aria-label={`Source ${part}`}
            onPress={() => onSource(Number(part) - 1)}
          >
            {part}
          </AriaButton>
        ) : (
          part
        ),
      )}
    </p>
  );
}

/** What the assistant made or changed: one row that names it and says where it stands. The thing itself is elsewhere. */
function Made({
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
      <span className="lab-ask-state">{state}</span>
    </>
  );
  return onPress ? (
    <AriaButton className="lab-ask-made" onPress={onPress}>
      {row}
    </AriaButton>
  ) : (
    <div className="lab-ask-made" role="group" aria-label={name}>
      {row}
    </div>
  );
}

/** Who wrote: a person's initials, inverted for oneself; the assistant's sign stands bare. */
function Author({ from }: { from: string | null }) {
  return (
    <span
      className="lab-ask-author"
      data-person={from === null ? undefined : from === ME ? 'me' : 'other'}
      aria-hidden="true"
    >
      {from === null ? <Icon name="ai" /> : initials(nameOf(from))}
    </span>
  );
}

/**
 * One chat, in LUN's own words: a question and its answer are two steps of one flow, joined by the line that fills when the
 * step is done (LUN-11.64). The question leads; no grounds and no boxes. Earlier ones wait, folded to two lines, and open
 * again where they stand: access stays, content closes (LUN-1.3). What still waits for a decision stays open.
 */
function Thread({
  chat,
  folded,
  onSource,
  onAsk,
}: {
  chat: Chat;
  folded: boolean;
  onSource: (index: number) => void;
  onAsk: (question: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [unfolded, setUnfolded] = useState<readonly number[]>([]);
  const answered = chat.entries.filter(({ answer }) => answer !== null).length;
  // What is new stands at the foot, next to the field.
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [chat.id, chat.entries.length, answered]);
  // When the card takes room from the conversation, its foot stays where it was.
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
  const toggle = (index: number, from: Element) => {
    const exchange = from.closest<HTMLElement>('.lab-ask-exchange')!;
    const height = exchange.offsetHeight;
    flushSync(() =>
      setUnfolded((now) =>
        now.includes(index) ? now.filter((one) => one !== index) : [...now, index],
      ),
    );
    disclose(exchange, height);
  };
  return (
    <div ref={box} className="lab-ask-thread" role="log" aria-label={chat.title} tabIndex={0}>
      {chat.entries.map((entry, index) => {
        const from = entry.from ?? ME;
        const last = index === chat.entries.length - 1;
        const foldable = folded && !last && entry.change?.state !== 'waiting';
        const closed = foldable && !unfolded.includes(index);
        const replied = entry.answer !== undefined;
        const asked = (
          <>
            <span className="ui-visually-hidden">{from === ME ? 'You' : nameOf(from)}: </span>
            <span className="lab-ask-question">{entry.ask}</span>
            <span className="lab-ask-when">
              {from !== ME && <span aria-hidden="true">{nameOf(from)} · </span>}
              {entry.at}
            </span>
            {foldable && <Icon name={closed ? 'chevron-right' : 'chevron-down'} />}
          </>
        );
        return (
          <div key={index} className="lab-ask-exchange" data-folded={closed || undefined}>
            <div className="lab-ask-turn">
              <div className="lab-ask-lane">
                <Author from={from} />
                {replied && !closed && (
                  <span
                    className="flow-line"
                    aria-hidden="true"
                    data-filled={entry.answer !== null || undefined}
                  >
                    <span className="flow-line-fill" />
                  </span>
                )}
              </div>
              <div className="lab-ask-body">
                {foldable ? (
                  <AriaButton
                    className="lab-ask-asked"
                    aria-expanded={!closed}
                    onPress={(event) => toggle(index, event.target)}
                  >
                    {asked}
                  </AriaButton>
                ) : (
                  <div className="lab-ask-asked">{asked}</div>
                )}
                {closed && replied && (
                  <p
                    className="lab-ask-gist"
                    // A press on the answer's line opens it too; the question above is the button for the keyboard.
                    onClick={(event) => toggle(index, event.currentTarget)}
                  >
                    {(entry.failed ?? entry.answer ?? '').replace(/\[|\]/g, '')}
                  </p>
                )}
                {!closed && entry.sent && entry.sent.length > 0 && (
                  <div className="lab-ask-with" role="group" aria-label="Sent along">
                    {entry.sent.map(chipOf).map((chip) => (
                      <span key={chip.id}>
                        <Icon name={chip.icon} />
                        {chip.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {replied && !closed && (
              <div className="lab-ask-turn" data-assistant>
                <div className="lab-ask-lane">
                  <Author from={null} />
                </div>
                <div className="lab-ask-body">
                  <span className="ui-visually-hidden">Assistant: </span>
                  {entry.answer === null ? (
                    <Pending
                      active
                      label={entry.long ? 'Running as a background job' : 'Answering'}
                    />
                  ) : entry.failed ? (
                    <>
                      <Made icon="alert-triangle" name="Not answered" state={entry.failed} />
                      {last && (
                        <div className="lab-ask-acts">
                          <Button onPress={() => onAsk(entry.ask)}>Try again</Button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <Cited text={entry.answer!} onSource={onSource} />
                      {entry.sources && chat.place && (
                        <div
                          className="lab-ask-acts"
                          role="group"
                          aria-label="Read for this answer"
                        >
                          {entry.sources.map((source) => (
                            <Button key={source} variant="text" onPress={() => onSource(source)}>
                              <Icon name="pilcrow" />
                              Paragraph {source + 1}
                            </Button>
                          ))}
                        </div>
                      )}
                      {entry.change && (
                        <Made
                          icon="pencil"
                          name={`Change to paragraph ${entry.change.index + 1}`}
                          state={STATES[entry.change.state]}
                          onPress={() => onSource(entry.change!.index)}
                        />
                      )}
                      {entry.file && (
                        <Made icon="file-text" name={entry.file.name} state={entry.file.about} />
                      )}
                      {/* Offered until something was said after it. */}
                      {entry.options && last && (
                        <div className="lab-ask-acts" role="group" aria-label="Answer with">
                          {entry.options.map((option) => (
                            <Button key={option} onPress={() => onAsk(option)}>
                              {option}
                            </Button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  {entry.by && <small className="lab-ask-when">{entry.by}</small>}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function AskLab() {
  const search = useAnchorSearch();
  const [conversation, setConversation] = useState('both');
  const [switchBy, setSwitchBy] = useState('cell');
  const [leaves, setLeaves] = useState('focus');

  const [placeId, setPlaceId] = useState<PlaceId>('atlas');
  const [texts, setTexts] = useState(
    () =>
      Object.fromEntries(PLACES.map(({ id, text }) => [id, text])) as Record<
        PlaceId,
        readonly string[]
      >,
  );
  const [chats, setChats] = useState(SEED);
  const [chatId, setChatId] = useState<string | null>('seed-atlas');
  /** What the assistant reads: a place, or nothing. */
  const [scope, setScope] = useState<PlaceId | null>('atlas');
  /** Who receives: the index, the assistant, or a person by id. */
  const [to, setTo] = useState('search');
  const [text, setText] = useState('');
  /** The change that waits in the Peek. */
  const [change, setChange] = useState<Change | null>(null);
  const [comments, setComments] = useState<readonly Comment[]>([]);
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(null);
  const [staged, setStaged] = useState(false);
  /** The open chats, in the order of their tabs. Closing one does not delete it: search and `/chats` still have it. */
  const [open, setOpen] = useState<readonly string[]>(() => SEED.map(({ id }) => id));
  const [plus, setPlus] = useState('always');
  const [earlier, setEarlier] = useState('folded');
  /** How thoroughly, by tab: a chat keeps its own. */
  const [hows, setHows] = useState<Readonly<Record<string, How>>>({});
  const [tune, setTune] = useState(false);
  /** The paragraphs of a place that go with the next question. */
  const [marks, setMarks] = useState<Partial<Record<PlaceId, readonly number[]>>>({});
  const [height, setHeight] = useState(CHAT_HEIGHT);
  const [revealed, setRevealed] = useState<number | null>(null);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);
  /** A place has a thread: the chat last shown there, which stands again when one comes back. */
  const last = useRef<Partial<Record<PlaceId, string | null>>>({
    atlas: 'seed-atlas',
    tower: 'seed-tower',
    home: 'seed-free',
  });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (revealed !== null)
      document.getElementById(`lab-ask-para-${revealed}`)?.scrollIntoView({ block: 'nearest' });
  }, [revealed, placeId]);

  const place = placeOf(placeId);
  const here = placeId === 'home' ? null : placeId;
  const chat = chats.find(({ id }) => id === chatId);
  const tab = chat?.id ?? 'new';
  // Over the Stage of chats the bar is where one writes to the assistant.
  const toNow = staged ? 'assistant' : to;
  // The choice of how is folded away once one writes, changes who receives or leaves.
  useEffect(() => setTune(false), [text, toNow, search.open]);
  const running = chats.find(({ entries }) =>
    entries.some((entry) => entry.long && entry.answer === null),
  );

  const goTo = (id: PlaceId) => {
    setPlaceId(id);
    setScope(id === 'home' ? null : id);
    setChatId(last.current[id] ?? null);
    setTo('search');
    setRevealed(null);
  };
  const showChat = (next: Chat) => {
    setOpen((ids) => (ids.includes(next.id) ? ids : [...ids, next.id]));
    setChatId(next.id);
    setScope(next.place);
    last.current[next.place ?? 'home'] = next.id;
    if (next.place && next.place !== placeId) {
      setPlaceId(next.place);
      setRevealed(null);
    }
    setTo('assistant');
    if (conversation === 'stage') setStaged(true);
  };
  const ask = (question: string) => {
    const id = chat?.id ?? `chat-${nextId.current++}`;
    const index = chat?.entries.length ?? 0;
    const marked = marks[placeId] ?? [];
    // A marked paragraph is read even where the place as a whole was taken out.
    const read = marked.length ? here : scope;
    const how = hows[chat?.id ?? 'new'] ?? AUTO;
    const { change: shorter, ...reply } = replyTo(
      question,
      read ? { ...placeOf(read), text: texts[read] } : null,
      marked,
    );
    const entry: Entry = {
      at: clock(),
      ask: question,
      sent: [...(scope ? [{ place: scope }] : []), ...marked.map((paragraph) => ({ paragraph }))],
      answer: null,
      long: reply.long,
      by: saidOf(how),
    };
    setHows((all) => ({ ...dropNew(all), [id]: how }));
    setMarks((all) => ({ ...all, [placeId]: [] }));
    setChats((all) =>
      chat
        ? all.map((one) => (one.id === id ? { ...one, entries: [...one.entries, entry] } : one))
        : [{ id, title: cut(question, 36), place: read, entries: [entry] }, ...all],
    );
    setOpen((ids) => (ids.includes(id) ? ids : [...ids, id]));
    setChatId(id);
    last.current[read ?? 'home'] = id;
    setTo('assistant');
    setText('');
    if (conversation === 'stage') setStaged(true);
    timers.current.push(
      window.setTimeout(
        () => {
          const made: Change | null =
            shorter && read
              ? {
                  id: nextId.current++,
                  place: read,
                  index: 1,
                  before: texts[read][1],
                  after: shorter,
                }
              : null;
          // Only one change waits: a new one replaces it.
          if (made) markChange('replaced');
          setChats((all) =>
            all.map((one) =>
              one.id === id
                ? {
                    ...one,
                    entries: one.entries.map((before, at) =>
                      at === index
                        ? {
                            ...before,
                            ...reply,
                            change: made ? { ...made, state: 'waiting' as const } : undefined,
                          }
                        : before,
                    ),
                  }
                : one,
            ),
          );
          if (made) setChange(made);
        },
        reply.long ? 4000 : 700,
      ),
    );
  };
  /** What became of a change: the waiting one, or one by its id. */
  function markChange(state: ChangeState, id?: number) {
    setChats((all) =>
      all.map((one) => ({
        ...one,
        entries: one.entries.map((entry) =>
          entry.change &&
          (id === undefined ? entry.change.state === 'waiting' : entry.change.id === id)
            ? { ...entry, change: { ...entry.change, state } }
            : entry,
        ),
      })),
    );
  }
  const toggleMark = (index: number) =>
    setMarks((all) => {
      const now = all[placeId] ?? [];
      return {
        ...all,
        [placeId]: now.includes(index)
          ? now.filter((one) => one !== index)
          : [...now, index].sort((a, b) => a - b),
      };
    });
  const newChat = (read: PlaceId | null) => {
    setHows(dropNew);
    setChatId(null);
    setScope(read);
    last.current[read ?? 'home'] = null;
    setTo('assistant');
  };
  const comment = (person: string) => {
    const before = comments;
    const at = clock();
    setComments([
      ...before,
      { id: nextId.current++, place: placeId, to: person, text: text.trim(), at },
    ]);
    setToast({
      message: `Comment for ${nameOf(person)} on ${place.name}`,
      undo: () => setComments(before),
    });
    setText('');
    setTo('search');
  };
  const applyChange = () => {
    if (!change) return;
    const before = texts;
    const waiting = change;
    setTexts({
      ...before,
      [change.place]: before[change.place].map((paragraph, index) =>
        index === change.index ? change.after : paragraph,
      ),
    });
    setChange(null);
    markChange('applied', waiting.id);
    setToast({
      message: `Paragraph ${change.index + 1} changed`,
      undo: () => {
        setTexts(before);
        setChange(waiting);
        markChange('waiting', waiting.id);
      },
    });
  };
  const discardChange = () => {
    if (!change) return;
    const waiting = change;
    setChange(null);
    markChange('discarded', waiting.id);
    setToast({
      message: 'Change discarded',
      undo: () => {
        setChange(waiting);
        markChange('waiting', waiting.id);
      },
    });
  };

  const sections =
    placeId === 'home'
      ? []
      : [
          {
            id: 'comments',
            label: 'Comments',
            icon: 'message-circle' as const,
            body: comments.some((one) => one.place === placeId) ? (
              <div className="ui-thread">
                {comments
                  .filter((one) => one.place === placeId)
                  .map((one) => (
                    <div key={one.id} className="ui-bubble" data-side="mine">
                      <div className="ui-bubble-head">
                        <strong>You to {nameOf(one.to)}</strong>
                        <small>{one.at}</small>
                      </div>
                      <p>{one.text}</p>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="lab-ask-none">No comments</p>
            ),
          },
        ];
  const pane = useInspectorPane({ mode: 'peek', sectionIds: sections.map(({ id }) => id) });

  // The rows above the well: what the first character asks for.
  const { kind, term } = parse(text);
  const has = (value: string) => value.toLowerCase().includes(term);
  const chatRow = (one: Chat): AskRow => {
    const said = one.entries.at(-1)!;
    return {
      id: `chat:${one.id}`,
      label: one.title,
      sign: { icon: 'messages' },
      ...(said.ask === one.title ? {} : { detail: said.ask }),
      // Where it belongs, if elsewhere; else when something was last said.
      ...(one.place === here
        ? { aside: said.at, note: true }
        : one.place
          ? { aside: placeOf(one.place).name, category: placeOf(one.place).category }
          : { aside: 'No context' }),
    };
  };
  let groups: readonly AskGroup[] = [];
  if (kind === 'command') {
    // What cannot run here is not listed (W4).
    const commands: AskRow[] = [
      ...(here
        ? [
            {
              id: 'cmd:new-here',
              label: `New chat about ${place.name}`,
              sign: { icon: 'plus' as const },
              aside: '/new',
            },
          ]
        : []),
      {
        id: 'cmd:new-free',
        label: 'New chat without context',
        sign: { icon: 'plus' },
        aside: '/new',
      },
      ...(conversation !== 'card'
        ? [
            {
              id: 'cmd:chats',
              label: 'All chats',
              sign: { icon: 'messages' as const },
              aside: '/chats',
            },
          ]
        : []),
      ...(here
        ? [
            {
              id: 'cmd:comments',
              label: 'Show comments',
              sign: { icon: 'message-circle' as const },
              aside: '/comments',
            },
          ]
        : []),
    ];
    const context: AskRow[] = here
      ? [
          ...(scope
            ? []
            : [
                {
                  id: 'cmd:context',
                  label: `Add ${place.name} to the context`,
                  sign: { icon: place.icon },
                  aside: '/context',
                },
              ]),
          ...texts[here].flatMap((_, index) =>
            marks[here]?.includes(index)
              ? []
              : [
                  {
                    id: `cmd:mark-${index}`,
                    label: `Add paragraph ${index + 1} to the context`,
                    sign: { icon: 'pilcrow' as const },
                    aside: '/mark',
                  },
                ],
          ),
        ]
      : [];
    const levels: AskRow[] = LEVELS.map((level) => ({
      id: `cmd:level-${level.id}`,
      label: `Answer: ${level.label}`,
      sign: { icon: level.icon },
      aside: `/${level.id}`,
    }));
    const found = (list: AskRow[]) =>
      list.filter((row) => has(row.label) || row.aside!.slice(1).startsWith(term));
    groups = [
      { id: 'commands', label: 'Commands', rows: found(commands) },
      { id: 'context', label: 'Context', rows: found(context) },
      { id: 'how', label: 'How thorough', rows: found(levels) },
    ];
  } else if (kind === 'address') {
    groups = [
      {
        id: 'assistant',
        label: 'Assistant',
        rows: has('Assistant')
          ? [{ id: 'to:assistant', label: 'Assistant', sign: { icon: 'ai' } }]
          : [],
      },
      {
        id: 'people',
        label: 'People',
        // A person gets a comment on the place; without a place there is nothing to comment on.
        rows: here
          ? PEOPLE.filter((person) => person.id !== ME && has(person.label)).map((person) => ({
              id: `to:${person.id}`,
              label: person.label,
              sign: { initials: initials(person.label) },
            }))
          : [],
      },
    ];
  } else if (toNow === 'search') {
    const found = chats.filter((one) => has(one.title));
    groups = [
      {
        id: 'matches',
        label: `In ${place.name}`,
        rows: term
          ? texts[placeId].flatMap((paragraph, index) =>
              has(paragraph)
                ? [
                    {
                      id: `para:${index}`,
                      label: `Paragraph ${index + 1}`,
                      sign: { icon: 'pilcrow' as const },
                      detail: around(paragraph, term),
                    },
                  ]
                : [],
            )
          : [],
      },
      {
        id: 'places',
        label: 'Go to',
        rows: term
          ? PLACES.filter((one) => one.id !== placeId && has(one.name)).map((one) => ({
              id: `place:${one.id}`,
              label: one.name,
              sign: { icon: one.icon },
            }))
          : [],
      },
      {
        id: 'chats',
        label: 'Chats',
        // The chats of this place first; the others say where they belong.
        rows: [
          ...found.filter((one) => one.place === here),
          ...found.filter((one) => one.place !== here),
        ].map(chatRow),
      },
      {
        id: 'ask',
        label: 'Assistant',
        rows:
          term && switchBy !== 'segment'
            ? [{ id: 'ask', label: `Ask “${text.trim()}”`, sign: { icon: 'ai' } }]
            : [],
      },
    ];
  }
  const rows = groups.flatMap((group) => group.rows);

  const choose = (id: string): boolean => {
    const [head, rest] = id.split(/:(.*)/);
    setText('');
    if (id === 'ask') ask(text.trim());
    else if (head === 'chat') showChat(chats.find((one) => one.id === rest)!);
    else if (head === 'to') setTo(rest);
    else if (id === 'cmd:context') {
      setScope(here);
      setTo('assistant');
    } else if (id.startsWith('cmd:mark-')) {
      toggleMark(Number(id.slice('cmd:mark-'.length)));
      setTo('assistant');
    } else if (id.startsWith('cmd:level-')) {
      const level = id.slice('cmd:level-'.length) as How['level'];
      setHows((all) => ({ ...all, [tab]: { ...(all[tab] ?? AUTO), level } }));
      setTo('assistant');
    } else if (id === 'cmd:new-here' || id === 'cmd:new-free') {
      newChat(id === 'cmd:new-here' ? here : null);
    } else {
      if (head === 'place') goTo(rest as PlaceId);
      else if (head === 'para') setRevealed(Number(rest));
      else if (id === 'cmd:chats') setStaged(true);
      else if (id === 'cmd:comments') pane.select('comments', true);
      return false;
    }
    return true;
  };

  const sign: Sign =
    toNow === 'search'
      ? { icon: 'search' }
      : toNow === 'assistant'
        ? { icon: 'ai' }
        : { initials: initials(nameOf(toNow)) };
  // The tabs are the open chats of this place and the ones without context, so that changing a tab never moves the Workspace.
  const tabs = open
    .map((id) => chats.find((one) => one.id === id)!)
    .filter((one) => one.place === here || one.place === null);
  const closeTab = (id: string) => {
    setOpen((ids) => ids.filter((one) => one !== id));
    for (const key of Object.keys(last.current) as PlaceId[])
      if (last.current[key] === id) last.current[key] = null;
    if (id !== tab) return;
    const at = tabs.findIndex((one) => one.id === id);
    const next = at < 0 ? tabs.at(-1) : (tabs[at + 1] ?? tabs[at - 1]);
    if (next) showChat(next);
    else newChat(here);
  };
  const thread =
    toNow === 'assistant' && !staged && conversation !== 'stage' ? (
      <ChatTabs
        options={[
          ...tabs.map((one) => ({ id: one.id, label: one.title })),
          ...(chat ? [] : [{ id: 'new', label: 'New chat' }]),
        ]}
        value={tab}
        height={height}
        quietPlus={plus === 'hover'}
        onChange={(id) => {
          const next = chats.find((one) => one.id === id);
          if (next) showChat(next);
        }}
        onClose={closeTab}
        onNew={() => {
          if (chat) newChat(here);
        }}
        onHeight={setHeight}
        onField={() => search.input.current?.focus()}
      >
        {chat && (
          <Thread
            key={chat.id}
            chat={chat}
            folded={earlier === 'folded'}
            onSource={setRevealed}
            onAsk={ask}
          />
        )}
      </ChatTabs>
    ) : undefined;

  // What goes with the next question, directly above the field.
  const refs = [
    ...(scope ? [{ ...chipOf({ place: scope }), remove: () => setScope(null) }] : []),
    ...(marks[placeId] ?? []).map((index) => ({
      ...chipOf({ paragraph: index }),
      remove: () => toggleMark(index),
    })),
  ];
  const how = hows[tab] ?? AUTO;
  const setHow = (next: How) => setHows((all) => ({ ...all, [tab]: next }));
  const context =
    toNow === 'assistant' && !staged ? (
      // The choice of how stands on a ground of its own; while it is open it takes the place of what goes with the question.
      <div
        className="lab-ask-tune"
        data-open={tune || undefined}
        // A choice with the pointer goes back to the field; the arrow keys stay in their group.
        onClickCapture={(event) => {
          if (event.detail > 0) requestAnimationFrame(() => search.input.current?.focus());
        }}
      >
        <div id="lab-ask-how" className="lab-ask-how" inert={!tune}>
          <Strip
            label="Thinking"
            options={LEVELS}
            value={how.level}
            onChange={(level) => setHow({ ...how, level: level as How['level'] })}
          />
        </div>
        <div className="lab-ask-context">
          <div className="lab-ask-swap">
            <div inert={!tune}>
              <Strip
                label="Model"
                options={MODELS}
                value={how.model}
                onChange={(model) => setHow({ ...how, model: model as How['model'] })}
              />
            </div>
            <div
              className="lab-ask-refs"
              inert={tune}
              role="group"
              aria-label="Goes with the question"
            >
              {refs.map((ref) => (
                <span key={ref.id} className="lab-ask-ref">
                  <Icon name={ref.icon} />
                  <span>{ref.label}</span>
                  <AriaButton
                    aria-label={`Remove ${ref.label}`}
                    onPress={() => {
                      // The cross goes with its chip: the field takes the focus first.
                      search.input.current?.focus();
                      ref.remove();
                    }}
                  >
                    <Icon name="x" />
                  </AriaButton>
                </span>
              ))}
            </div>
          </div>
          <IconButton
            icon={levelOf(how).icon}
            label={`How thorough: ${saidOf(how) ?? 'Auto'}`}
            variant="text"
            aria-expanded={tune}
            aria-controls="lab-ask-how"
            onPress={(event) => {
              setTune(!tune);
              // The keyboard goes into the choice it opened; the pointer stays with the field.
              if (!tune && (event.pointerType === 'keyboard' || event.pointerType === 'virtual'))
                requestAnimationFrame(() =>
                  document.querySelector<HTMLElement>('#lab-ask-how input:checked')?.focus(),
                );
              else search.input.current?.focus();
            }}
          />
        </div>
      </div>
    ) : undefined;

  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Ask
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Ask">
              <Choice
                label="Conversation"
                options={CONVERSATION}
                value={conversation}
                onChange={(id) => {
                  setConversation(id);
                  if (id === 'card') setStaged(false);
                }}
              />
              <Choice label="Switch" options={SWITCH} value={switchBy} onChange={setSwitchBy} />
              <Choice label="Leaves" options={LEAVES} value={leaves} onChange={setLeaves} />
              <Choice label="Plus" options={PLUS} value={plus} onChange={setPlus} />
              <Choice label="Earlier" options={EARLIER} value={earlier} onChange={setEarlier} />
            </div>
          </div>
          <p>
            A proposal: the answers are stand-ins. Take the bar at the bottom and type to search,
            “/” for commands, “@” for the Assistant or a person. While asking, press a paragraph to
            send it along. Ask to “shorten paragraph 2” for a change, or for “the whole document”
            for a long run.
          </p>
        </div>
      </div>
      <div
        className="lab-ask-frame"
        // Escape folds the choice of how away first, wherever in the card the focus is.
        onKeyDownCapture={(event) => {
          if (!tune || event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          setTune(false);
          search.input.current?.focus();
        }}
      >
        <LabShell
          path={here ? ['Harbor operations', place.name] : ['Harbor operations']}
          pane={pane}
          sections={sections}
          // A Stage has its own Rail: the places are the Workspace's.
          steps={
            staged
              ? []
              : PLACES.map((one) => ({
                  id: one.id,
                  label: one.name,
                  icon: one.icon,
                  selected: one.id === placeId,
                  run: () => goTo(one.id),
                }))
          }
          foot={
            running
              ? [
                  {
                    id: 'job',
                    label: `Background job: ${running.title}`,
                    icon: 'clock',
                    ring: null,
                    run: () => {
                      showChat(running);
                      search.show();
                    },
                  },
                ]
              : []
          }
          slots={{
            actions: [],
            commit:
              change?.place === placeId
                ? { label: 'Apply change', icon: 'check', run: applyChange }
                : null,
            remove:
              change?.place === placeId
                ? { label: 'Discard change', icon: 'trash', run: discardChange }
                : null,
          }}
          feedback={
            toast && (
              <Toast
                actionLabel="Undo"
                onAction={() => {
                  toast.undo();
                  setToast(null);
                }}
                dismissLabel="Dismiss"
                onDismiss={() => setToast(null)}
              >
                {toast.message}
              </Toast>
            )
          }
          closeStage={() => setStaged(false)}
          stage={
            staged && (
              <StageFrame title="Chats">
                <StageDetail
                  kind="lab-ask-chats"
                  listLabel="Chats"
                  list={chats.map((one) => (
                    <Button
                      key={one.id}
                      variant={one.id === chatId ? 'solid' : 'ghost'}
                      aria-pressed={one.id === chatId}
                      onPress={() => showChat(one)}
                    >
                      <span className="lab-ask-chat">
                        <span>{one.title}</span>
                        <span className="lab-ask-aside">
                          {one.place ? placeOf(one.place).name : 'No context'}
                          <CategoryDot
                            category={one.place ? placeOf(one.place).category : 'system'}
                          />
                        </span>
                      </span>
                    </Button>
                  ))}
                >
                  {chat ? (
                    <Thread
                      chat={chat}
                      // The Stage is where one reads: nothing is folded there.
                      folded={false}
                      onAsk={ask}
                      onSource={(index) => {
                        setStaged(false);
                        setRevealed(index);
                      }}
                    />
                  ) : (
                    <EmptyState title="New chat">Write in the bar below.</EmptyState>
                  )}
                </StageDetail>
              </StageFrame>
            )
          }
          bar={{
            label: 'Search',
            open: search.open,
            show: search.show,
            dismiss: () => search.onOpenChange(false, true),
            overStage: true,
            node: (
              <AskBar
                label={
                  toNow === 'search'
                    ? 'Search'
                    : toNow === 'assistant'
                      ? 'Ask Assistant'
                      : `Comment for ${nameOf(toNow)}`
                }
                // What the assistant reads is not said here: selections will add to it, and one word cannot hold them.
                context={toNow === 'assistant' ? undefined : place.name}
                category={here ? place.category : 'system'}
                to={sign}
                sendLabel={toNow !== 'search' && kind === 'search' ? 'Send' : undefined}
                // One Volcano per view: a change waiting in the Peek has it (LUN-12.7).
                sendVariant={
                  toNow === 'assistant' && change?.place !== placeId ? 'primary' : 'solid'
                }
                onCell={
                  switchBy === 'cell' && !staged
                    ? () => setTo(to === 'search' ? 'assistant' : 'search')
                    : undefined
                }
                cellLabel={
                  to === 'search' ? 'Searching: switch to asking' : 'Asking: switch to searching'
                }
                above={
                  <>
                    {switchBy === 'segment' && !staged && (
                      <div className="lab-ask-above">
                        <SegmentedControl
                          label="The bar"
                          options={[
                            { id: 'search', label: 'Search' },
                            { id: 'assistant', label: 'Ask' },
                          ]}
                          value={to === 'search' ? 'search' : 'assistant'}
                          onChange={setTo}
                        />
                      </div>
                    )}
                    {context}
                  </>
                }
                groups={groups}
                firstActive={kind !== 'search' || (rows.length === 1 && rows[0].id === 'ask')}
                thread={thread}
                working={Boolean(chat?.entries.some((entry) => entry.answer === null))}
                stay={leaves === 'escape' && Boolean(thread)}
                value={text}
                open={search.open}
                // The hook holds the field it focuses; here that is a textarea.
                inputRef={search.input as unknown as Ref<HTMLTextAreaElement>}
                moreLabel="More"
                emptyLabel={toNow === 'search' || kind !== 'search' ? 'No matches' : undefined}
                onChange={setText}
                onOpenChange={search.onOpenChange}
                onChoose={choose}
                onSend={() => {
                  if (toNow === 'assistant') ask(text.trim());
                  else if (toNow !== 'search') comment(toNow);
                }}
                onBack={() => {
                  if (staged || to === 'search') return false;
                  setTo('search');
                  return true;
                }}
              />
            ),
          }}
        >
          <div className="lab-centered lab-ask-work">
            {texts[placeId].map((paragraph, index) =>
              change?.place === placeId && change.index === index ? (
                <p key={index} id={`lab-ask-para-${index}`} data-revealed>
                  <del>{paragraph}</del> <ins>{change.after}</ins>
                </p>
              ) : (
                <p
                  key={index}
                  id={`lab-ask-para-${index}`}
                  data-revealed={revealed === index || undefined}
                  data-marked={marks[placeId]?.includes(index) || undefined}
                  data-markable={(toNow === 'assistant' && here !== null) || undefined}
                  // While asking, a press marks the paragraph for the question; the keyboard does it with “/mark”.
                  onMouseDown={(event) => {
                    if (toNow === 'assistant' && search.open) event.preventDefault();
                  }}
                  onClick={() => {
                    if (toNow !== 'assistant' || !here || !getSelection()?.isCollapsed) return;
                    toggleMark(index);
                    search.show();
                  }}
                >
                  {paragraph}
                </p>
              ),
            )}
            {!here && <p>Two documents: Atlas and Tower interview. Chats here have no context.</p>}
          </div>
        </LabShell>
      </div>
    </div>
  );
}
