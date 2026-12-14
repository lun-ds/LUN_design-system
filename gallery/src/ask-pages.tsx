import { useRef, useState } from 'react';
import {
  AskBar,
  AskContext,
  ChatTabs,
  Conversation,
  Exchange,
  Gist,
  Made,
  Marker,
  Pending,
  Turn,
  TurnHead,
  TurnNote,
  type AskGroup,
} from '@lun-ds/ui';
import type { Specimen } from './pages';

// The Anchor that asks and what stands on its card (decisions AK1 to AK5). The content is stand-in: a product brings its own.
const TABS = [
  { id: 'berths', label: 'Berth figures' },
  { id: 'quay', label: 'Quay works' },
  { id: 'plan', label: 'Arrival plan' },
  { id: 'carriers', label: 'Bulk carriers' },
];
const LEVELS = [
  { id: 'auto', label: 'Auto', icon: 'gauge' },
  { id: 'fast', label: 'Fast', icon: 'bolt' },
  { id: 'thorough', label: 'Thorough', icon: 'brain' },
] as const;
const MODELS = [
  { id: 'level', label: 'By level' },
  { id: 'a', label: 'Model A' },
  { id: 'b', label: 'Model B' },
] as const;

const GROUPS: AskGroup[] = [
  {
    id: 'places',
    label: 'Places',
    rows: [
      {
        id: 'atlas',
        label: 'Atlas',
        detail: 'The harbor has eleven berths',
        aside: 'Document',
        category: 'work',
        sign: { icon: 'file-text' },
      },
      {
        id: 'chat',
        label: 'Berth figures',
        detail: 'Where do the berth figures come from?',
        aside: '09:12',
        note: true,
        sign: { icon: 'messages' },
      },
    ],
  },
];

function Turns() {
  const [open, setOpen] = useState(false);
  return (
    <Conversation label="Berth figures" follow="a">
      <Exchange folded={!open}>
        <Turn marker={<Marker sign={{ initials: 'ML' }} tone="quiet" />}>
          <TurnHead speaker="You" time="09:12" onPress={() => setOpen(!open)} expanded={open}>
            Where do the berth figures come from?
          </TurnHead>
          {!open && (
            <Gist onPress={() => setOpen(true)}>
              The figure of eleven berths stands in the first paragraph.
            </Gist>
          )}
        </Turn>
        {open && (
          <Turn answer marker={<Marker sign={{ icon: 'ai' }} />}>
            The figure of eleven berths stands in the first paragraph.
          </Turn>
        )}
      </Exchange>
      <Exchange>
        <Turn marker={<Marker sign={{ initials: 'ML' }} tone="current" />} line="filled">
          <TurnHead speaker="You" time="09:14">
            And the two for bulk carriers?
          </TurnHead>
        </Turn>
        <Turn answer marker={<Marker sign={{ icon: 'ai' }} />}>
          Only the first paragraph names them.
          <Made icon="pencil" name="Change to paragraph 1" state="Waiting in the Peek" />
          <TurnNote>Auto</TurnNote>
        </Turn>
      </Exchange>
      <Exchange>
        <Turn marker={<Marker sign={{ initials: 'ML' }} tone="current" />} line="open">
          <TurnHead speaker="You" time="09:15">
            Check the tide table.
          </TurnHead>
        </Turn>
        <Turn answer marker={<Marker sign={{ icon: 'ai' }} />}>
          <Pending active label="Answering" />
        </Turn>
      </Exchange>
    </Conversation>
  );
}

/** The card in a shell, as the Anchor is shown: searching with its rows, or asking with chats, the line above the field and the choices. */
function AskBox({
  open = false,
  asking = false,
  tune = false,
}: {
  open?: boolean;
  asking?: boolean;
  tune?: boolean;
}) {
  const [text, setText] = useState(open && !asking ? 'berth' : '');
  const [taken, setTaken] = useState(open);
  const [tab, setTab] = useState('berths');
  const [height, setHeight] = useState(240);
  const [how, setHow] = useState<{ level: string; model: string }>({
    level: 'auto',
    model: 'level',
  });
  const [tuning, setTuning] = useState(tune);
  const [chips, setChips] = useState(['Atlas', 'Paragraph 2']);
  const field = useRef<HTMLTextAreaElement>(null);
  const choice = (
    label: string,
    options: typeof LEVELS | typeof MODELS,
    key: 'level' | 'model',
  ) => ({
    label,
    options,
    value: how[key],
    onChange: (id: string) => setHow({ ...how, [key]: id }),
    earlier: `${label}: earlier options`,
    more: `${label}: more options`,
  });
  return (
    <div className="shell gallery-box" style={{ width: 600, height: asking ? 520 : 340 }}>
      <AskBar
        label={asking ? 'Ask Assistant' : 'Search'}
        context={asking ? undefined : 'Atlas'}
        to={asking ? { icon: 'ai' } : { icon: 'search' }}
        cellLabel={asking ? 'Asking: switch to searching' : 'Searching: switch to asking'}
        onCell={() => {}}
        sendLabel={asking ? 'Send' : undefined}
        groups={asking ? [] : GROUPS}
        firstActive={false}
        stay={open}
        value={text}
        open={taken}
        category="work"
        inputRef={field}
        moreLabel="More"
        emptyLabel="No matches"
        onChange={setText}
        onOpenChange={setTaken}
        onChoose={() => true}
        onSend={() => setText('')}
        onBack={() => false}
        thread={
          asking ? (
            <ChatTabs
              options={TABS}
              value={tab}
              height={height}
              defaultHeight={240}
              onChange={setTab}
              onClose={() => {}}
              onNew={() => {}}
              onHeight={setHeight}
              onField={() => field.current?.focus()}
              labels={{
                tabs: 'Chats',
                close: 'Close',
                height: 'Height of the conversation',
                earlier: 'Earlier chats',
                later: 'Later chats',
                add: 'New chat',
              }}
            >
              <Turns />
            </ChatTabs>
          ) : undefined
        }
        above={
          asking ? (
            <AskContext
              chips={chips.map((chip) => ({
                id: chip,
                icon: chip === 'Atlas' ? 'file-text' : 'pilcrow',
                label: chip,
                removeLabel: `Remove ${chip}`,
                onRemove: () => setChips(chips.filter((one) => one !== chip)),
              }))}
              chipsLabel="Goes with the question"
              choices={[choice('Thinking', LEVELS, 'level'), choice('Model', MODELS, 'model')]}
              tuneIcon={LEVELS.find(({ id }) => id === how.level)!.icon}
              tuneLabel="How thorough"
              open={tuning}
              onOpenChange={setTuning}
              onField={() => field.current?.focus()}
            />
          ) : undefined
        }
      />
    </div>
  );
}

export const ASK_SPECIMENS: { id: string; specimens: Specimen[] }[] = [
  {
    id: 'ask-bar',
    specimens: [
      {
        label: 'Closed: the Anchor with who receives in its cell',
        cells: { rest: () => <AskBox /> },
      },
      {
        label: 'Taken and searching: rows, the cell the index, the place at the end',
        cells: { 'open-search': () => <AskBox open /> },
      },
      {
        label: 'Taken and asking: chats on the card, what goes with the question, the conversation',
        cells: { 'open-search': () => <AskBox open asking /> },
      },
    ],
  },
  {
    id: 'ask-context',
    specimens: [
      {
        label: 'What goes with the question as chips, and the one icon that opens the choices',
        cells: { 'open-search': () => <AskBox open asking /> },
      },
      {
        label: 'The choices open in the card, on a ground of their own',
        cells: { 'open-search': () => <AskBox open asking tune /> },
      },
    ],
  },
  {
    id: 'chat-tabs',
    specimens: [
      {
        label:
          'Chats as folder tabs, the chosen one running out into its conversation, the handle at the top edge',
        cells: { 'open-search': () => <AskBox open asking /> },
      },
    ],
  },
  {
    id: 'conversation',
    specimens: [
      {
        label:
          'Steps of a flow: an earlier exchange folded, an answered one with what was made, one waiting for its answer',
        cells: { 'open-search': () => <AskBox open asking /> },
      },
    ],
  },
];
