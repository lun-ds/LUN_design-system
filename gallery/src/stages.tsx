import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ActionList,
  AnchorBar,
  Button,
  Checkbox,
  DialogHost,
  EmptyState,
  IconButton,
  PeekFrame,
  RailFrame,
  Select,
  ShellFrame,
  StageBoard,
  StageBoardColumn,
  StageCanvas,
  StageDetail,
  StageFocus,
  StageFrame,
  StageGroup,
  StageOverview,
  StagePreview,
  StageSections,
  StageSection,
  StageSingle,
  StageSplit,
  StageSteps,
  StageTable,
  StageTile,
  StageTiles,
  StatusList,
  StatusRow,
  Switch,
  TextField,
  peekIsEmpty,
  useAnchorSearch,
  type IconName,
  type PeekSlots,
} from '../../packages/ui/src';
import { SIZES, type Size } from './manifest';
import './stages.css';
import './theme';

/**
 * every layout a Stage could take, each a known layout from existing software, drawn with LUN's tokens. The owner
 * tries them and decides which become Stage templates (LUN-17.11). The shell is the package's; only the Stage's body is new.
 */
const LAYOUTS = {
  column: {
    title: 'Account',
    use: 'Column: one form at reading width, labels inside the fields; the free column may hold a picture that helps',
  },
  rows: {
    title: 'Settings',
    use: 'Rows: name and help left, its switch or field right (system settings)',
  },
  detail: {
    title: 'Speakers',
    use: 'List and detail: pick left; right the person large, then facts, a field, their words (contacts)',
  },
  split: {
    title: 'Translation',
    use: 'Split: two equal sides, row by row (source and target, compare)',
  },
  preview: {
    title: 'Export',
    use: 'Preview: the effect large, its options beside it (print, export)',
  },
  tiles: { title: 'Add-ons', use: 'Tiles: items of equal weight in a grid (a store, templates)' },
  table: {
    title: 'Projects',
    use: 'Table: many items with the same facts; what is shown and adding sit in the Peek (files, records)',
  },
  steps: {
    title: 'New project',
    use: 'Steps: the steps on top, one question in the middle, Back and Next in the Peek (setup, import)',
  },
  overview: {
    title: 'Overview',
    use: 'Overview: a few figures, then two lists of rows that lead on (a start page)',
  },
  board: { title: 'Review', use: 'Board: items moving through columns (a workflow)' },
  focus: {
    title: 'Projects',
    use: 'Focus: one message and one next step (empty, done, a question)',
  },
  canvas: {
    title: 'Preview',
    use: 'Canvas: the content fills the Stage, tools float (video, a plan)',
  },
} as const;
type Layout = keyof typeof LAYOUTS;

const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'de', label: 'German' },
  { id: 'fr', label: 'French' },
];
const PEOPLE = [
  ['Ada Moreau', 'Narrator', 'French', '148 lines'],
  ['Jonas Weber', 'Interviewer', 'German', '96 lines'],
  ['Mina Okafor', 'Guest', 'English', '212 lines'],
  ['Tom Sand', 'Guest', 'English', '37 lines'],
] as const;
const ADDONS: readonly [string, string, IconName, boolean][] = [
  ['Local speech', 'Speech to text on this computer.', 'activity', true],
  ['Cloud speech', 'Speech to text through a web service.', 'upload', false],
  ['Translator', 'Machine translation with formality.', 'language', true],
  ['Easy reading', 'Checks for easy-to-read subtitles.', 'file', false],
  ['SRT and WebVTT', 'Import and export subtitle files.', 'download', true],
  ['XLIFF', 'Translation unit exchange.', 'table', false],
];
const PROJECTS = [
  ['Harbour documentary', 'German, English', 'In review', '14 Nov 2026'],
  ['Tower interview', 'English', 'Draft', '12 Nov 2026'],
  ['Atlas trailer', 'French, German', 'Exported', '9 Nov 2026'],
  ['Night shift', 'English', 'Draft', '2 Nov 2026'],
  ['Open day', 'German', 'In review', '28 Oct 2026'],
] as const;
const LINES = [
  ['We arrived at the harbour before sunrise.', 'Wir kamen vor Sonnenaufgang am Hafen an.'],
  ['The cranes were already moving.', 'Die Kräne bewegten sich schon.'],
  ['Nobody spoke for a while.', 'Eine Weile sagte niemand etwas.'],
  ['Then the first ship came in.', 'Dann lief das erste Schiff ein.'],
] as const;

const STEPS = [
  { id: 'name', label: 'Name', icon: 'file', ask: 'What is the project called?' },
  { id: 'media', label: 'Media', icon: 'video', ask: 'Which video is it about?' },
  { id: 'languages', label: 'Languages', icon: 'language', ask: 'Which language is spoken?' },
] as const;
type StepId = (typeof STEPS)[number]['id'];
/** A picture in the free column, only where it helps the task: it shows what the fields beside it change. */
function Visual({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="sl-visual">
      {children}
      <figcaption className="sl-note">{caption}</figcaption>
    </figure>
  );
}
const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
function Portrait({ name, note }: { name: string; note: string }) {
  const initials = initialsOf(name);
  return (
    <div className="sl-portrait">
      <span className="sl-initials" aria-hidden="true">
        {initials}
      </span>
      <span className="sl-title">{name || 'No name'}</span>
      <span className="sl-note">{note}</span>
    </div>
  );
}
const STATES = ['Draft', 'In review', 'Exported'] as const;
type Shown = Record<(typeof STATES)[number], boolean>;

function Body({
  layout,
  step,
  setStep,
  shown,
}: {
  layout: Layout;
  step: StepId;
  setStep: (id: StepId) => void;
  shown: Shown;
}) {
  const [name, setName] = useState('Ada Moreau');
  const [project, setProject] = useState('Harbour');
  const [language, setLanguage] = useState('en');
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const flag = (id: string, label: string) => (
    <Checkbox
      label={label}
      checked={Boolean(flags[id])}
      onChange={(on) => setFlags((now) => ({ ...now, [id]: on }))}
    />
  );
  /** On or off, in place (LUN-11.65): the row's name is the switch's label. */
  const toggle = (id: string, label: string) => (
    <Switch
      aria-label={label}
      isSelected={Boolean(flags[id])}
      onChange={(on) => setFlags((now) => ({ ...now, [id]: on }))}
    />
  );
  const [person, setPerson] = useState(0);
  switch (layout) {
    case 'column':
      return (
        <StageSingle
          asideLabel="How others see you"
          aside={
            <Visual caption="How others see you">
              <Portrait
                name={name}
                note={`Speaks ${LANGUAGES.find((entry) => entry.id === language)?.label}`}
              />
            </Visual>
          }
        >
          <StageGroup title="You">
            <TextField label="Name" labelPlacement="inside" value={name} onChange={setName} />
            <TextField label="Email" labelPlacement="inside" defaultValue="ada@example.org" />
          </StageGroup>
          <StageGroup title="Work">
            <TextField label="Organization" labelPlacement="inside" defaultValue="Harbour Works" />
            <Select
              label="Native language"
              labelPlacement="inside"
              choices={LANGUAGES}
              value={language}
              onChange={setLanguage}
            />
          </StageGroup>
        </StageSingle>
      );
    case 'rows':
      return (
        <StageSections>
          <StageSection title="App language" help="The language of menus and messages.">
            <Select
              label="App language"
              choices={LANGUAGES}
              value={language}
              onChange={setLanguage}
            />
          </StageSection>
          <StageSection title="Save automatically" help="A project is saved after every change.">
            {toggle('autosave', 'Save automatically')}
          </StageSection>
          <StageSection
            title="Compact rows"
            help="Lists show more lines with less space between them."
          >
            {toggle('compact', 'Compact rows')}
          </StageSection>
          <StageSection title="Check spelling" help="Subtitles are checked while you type.">
            {toggle('spelling', 'Check spelling')}
          </StageSection>
        </StageSections>
      );
    case 'detail':
      return (
        <StageDetail
          kind="stages-detail"
          listLabel="Speakers"
          list={PEOPLE.map(([who, role], index) => (
            <Button
              key={who}
              variant={index === person ? 'solid' : 'text'}
              aria-current={index === person ? 'true' : undefined}
              onPress={() => setPerson(index)}
            >
              <span className="sl-initials" data-size="small" aria-hidden="true">
                {initialsOf(who)}
              </span>
              <span className="sl-row-text">
                <span>{who}</span>
                <span className="sl-list-note">{role}</span>
              </span>
            </Button>
          ))}
        >
          {/* The person first, large; then what is known, then what can be changed, then their own words. */}
          <header className="sl-profile-head">
            <span className="sl-initials" data-size="large" aria-hidden="true">
              {initialsOf(PEOPLE[person]![0])}
            </span>
            <div className="sl-row-text">
              <h2 className="sl-name">{PEOPLE[person]![0]}</h2>
              <p className="sl-help">{PEOPLE[person]![1]}</p>
            </div>
          </header>
          <StatusList layout="columns">
            <StatusRow label="Language" value={PEOPLE[person]![2]} />
            <StatusRow label="Spoken" value={PEOPLE[person]![3]} />
            <StatusRow label="Voice" value="Not assigned" />
          </StatusList>
          <TextField
            key={person}
            label="Shown as"
            labelPlacement="inside"
            defaultValue={PEOPLE[person]![0]}
          />
          <StageGroup title="Says">
            {LINES.slice(person % 2, (person % 2) + 2).map(([line]) => (
              <p className="sl-quote" key={line}>
                {line}
              </p>
            ))}
          </StageGroup>
        </StageDetail>
      );
    case 'split':
      return (
        <StageSplit
          kind="stages-split"
          ratio="1:1"
          sideLabel="German"
          main={
            <>
              <h2 className="sl-heading">English</h2>
              {LINES.map(([source]) => (
                <p className="sl-line" key={source}>
                  {source}
                </p>
              ))}
            </>
          }
          side={
            <>
              <h2 className="sl-heading">German</h2>
              {LINES.map(([, target], index) => (
                <TextField key={target} label={`Line ${index + 1}`} defaultValue={target} />
              ))}
            </>
          }
        />
      );
    case 'preview':
      return (
        <StagePreview
          kind="stages-preview"
          previewLabel="Preview of the export"
          optionsLabel="Options"
          preview={
            <div className="sl-picture">
              <p className="sl-subtitle">Wir kamen vor Sonnenaufgang am Hafen an.</p>
            </div>
          }
          options={
            <>
              <StageGroup title="Format">
                <Select
                  label="File"
                  showLabel
                  choices={[
                    { id: 'en', label: 'SRT' },
                    { id: 'de', label: 'WebVTT' },
                    { id: 'fr', label: 'Burned into the video' },
                  ]}
                  value={language}
                  onChange={setLanguage}
                />
              </StageGroup>
              <StageGroup title="Text">
                {flag('speaker', 'Show the speaker')}
                {flag('two', 'Two lines at most')}
              </StageGroup>
            </>
          }
        />
      );
    case 'tiles':
      return (
        <StageTiles>
          {ADDONS.map(([name, text, icon, installed]) => (
            <StageTile
              key={name}
              title={name}
              help={text}
              icon={icon}
              action={
                <>
                  <span className="sl-note">{installed ? 'Installed' : 'Synthetic Labs'}</span>
                  <Button variant={installed ? 'text' : 'ghost'}>
                    {installed ? 'Remove' : 'Install'}
                  </Button>
                </>
              }
            />
          ))}
        </StageTiles>
      );
    case 'table': {
      const rows = PROJECTS.filter((row) => shown[row[2]]);
      const names = STATES.filter((state) => shown[state]);
      return (
        <StageTable
          label="Projects"
          onOpen={() => {}}
          shown={
            names.length === STATES.length
              ? `All ${PROJECTS.length} projects`
              : `${rows.length} of ${PROJECTS.length} projects: ${names.join(', ') || 'none shown'}`
          }
          columns={[
            { id: 'project', label: 'Project' },
            { id: 'languages', label: 'Languages' },
            { id: 'state', label: 'State' },
            { id: 'changed', label: 'Changed' },
          ]}
          rows={rows.map((row) => ({ id: row[0], cells: row }))}
          empty={<EmptyState title="Nothing shown">Choose what to show in the Peek.</EmptyState>}
        />
      );
    }
    case 'steps': {
      const at = STEPS.findIndex((entry) => entry.id === step);
      return (
        <StageSteps
          label="Steps"
          steps={STEPS.map(({ id, label }) => ({ id, label }))}
          current={step}
          onStep={(id) => setStep(id as StepId)}
        >
          <h2 className="sl-name">{STEPS[at]!.ask}</h2>
          {step === 'name' && (
            <TextField label="Name" labelPlacement="inside" value={project} onChange={setProject} />
          )}
          {step === 'media' && (
            <>
              <p className="sl-help">The subtitles are timed against it.</p>
              <Button>Choose a file</Button>
              <div className="sl-picture" role="img" aria-label="The chosen video">
                <p className="sl-note">No video yet</p>
              </div>
            </>
          )}
          {step === 'languages' && (
            <Select
              label="Language"
              labelPlacement="inside"
              choices={LANGUAGES}
              value={language}
              onChange={setLanguage}
            />
          )}
        </StageSteps>
      );
    }
    case 'overview':
      return (
        <StageOverview
          figures={
            <StatusList layout="columns">
              <StatusRow label="Projects" value="12" />
              <StatusRow label="In review" value="3" />
              <StatusRow label="Lines today" value="418" />
              <StatusRow label="Exports this week" value="5" />
            </StatusList>
          }
        >
          {(
            [
              ['Needs you', PROJECTS.slice(0, 3).map((row) => [row[0], row[2]] as const)],
              ['Last opened', PROJECTS.slice(2).map((row) => [row[0], row[3]] as const)],
            ] as const
          ).map(([title, rows]) => (
            <StageGroup title={title} key={title}>
              <ActionList
                label={title}
                onAction={() => {}}
                actions={rows.map(([label, note]) => ({
                  id: label,
                  label,
                  description: note,
                  icon: 'arrow-right' as const,
                }))}
              />
            </StageGroup>
          ))}
        </StageOverview>
      );
    case 'board':
      return (
        <StageBoard>
          {['Draft', 'In review', 'Exported'].map((state) => {
            const cards = PROJECTS.filter((row) => row[2] === state);
            return (
              <StageBoardColumn key={state} title={state}>
                {cards.map(([name, languages, , date]) => (
                  <StageTile key={name}>
                    <span>{name}</span>
                    <span className="sl-note">{languages}</span>
                    <span className="sl-note">{date}</span>
                  </StageTile>
                ))}
              </StageBoardColumn>
            );
          })}
        </StageBoard>
      );
    case 'focus':
      return (
        <StageFocus>
          <EmptyState title="No project yet" actionLabel="New project" onAction={() => {}}>
            A project holds one video, its subtitles and their translations.
          </EmptyState>
        </StageFocus>
      );
    case 'canvas':
      return (
        <StageCanvas label="Preview">
          <div className="sl-canvas-tools" role="toolbar" aria-label="View">
            <IconButton icon="plus" label="Zoom in" variant="text" />
            <IconButton icon="arrows-maximize" label="Fit" variant="text" />
            <IconButton icon="list" label="Lines" variant="text" />
          </div>
          <p className="sl-subtitle">Wir kamen vor Sonnenaufgang am Hafen an.</p>
        </StageCanvas>
      );
  }
}

/** Where a commit belongs to the layout's task, the Peek holds it. */
const COMMITS: Partial<Record<Layout, string>> = {
  column: 'Save',
  rows: 'Apply',
  preview: 'Export',
};

function read(): { layout: Layout; size: Size } {
  const params = new URLSearchParams(location.search);
  const layout = params.get('layout') ?? '';
  const size = params.get('size') ?? '';
  return {
    layout: layout in LAYOUTS ? (layout as Layout) : 'column',
    size: (SIZES as readonly string[]).includes(size) ? (size as Size) : 'm',
  };
}

function Stages() {
  const [state, setState] = useState(read);
  const search = useAnchorSearch();
  const [step, setStep] = useState<StepId>('name');
  const at = STEPS.findIndex((entry) => entry.id === step);
  const [shown, setShown] = useState<Shown>({ Draft: true, 'In review': true, Exported: true });
  useEffect(() => {
    document.documentElement.dataset.density = state.size;
    history.replaceState(null, '', `?${new URLSearchParams(state)}`);
  }, [state]);
  const { title, use } = LAYOUTS[state.layout];
  const commit = COMMITS[state.layout];
  // Steps: going on is the one Volcano in the Peek (Next, then Create), going back a neutral action above it.
  // Table: what is shown and adding are Peek actions too; the Stage holds the table alone.
  const slots: PeekSlots =
    state.layout === 'steps'
      ? {
          actions:
            at > 0
              ? [
                  {
                    id: 'back',
                    label: 'Back',
                    icon: 'arrow-left',
                    run: () => setStep(STEPS[at - 1]!.id),
                  },
                ]
              : [],
          commit:
            at < STEPS.length - 1
              ? { label: 'Next', icon: 'arrow-right', run: () => setStep(STEPS[at + 1]!.id) }
              : { label: 'Create', icon: 'check', run: () => {} },
          remove: null,
        }
      : state.layout === 'table'
        ? {
            actions: [
              {
                id: 'show',
                label: 'Show',
                icon: 'eye',
                run: () => {},
                choices: STATES.map((id) => ({
                  id,
                  label: id,
                  checked: shown[id],
                  onChange: (on: boolean) => setShown((now) => ({ ...now, [id]: on })),
                })),
              },
              { id: 'new', label: 'New project', icon: 'plus', run: () => {} },
            ],
            commit: null,
            remove: null,
          }
        : {
            actions: [],
            commit: commit ? { label: commit, icon: 'check', run: () => {} } : null,
            remove: null,
          };
  return (
    <div className="stages">
      <form className="stages-bar" aria-label="Layout">
        <label>
          Layout
          <select
            value={state.layout}
            onChange={(event) => setState({ ...state, layout: event.target.value as Layout })}
          >
            {(Object.keys(LAYOUTS) as Layout[]).map((id) => (
              <option key={id} value={id}>
                {LAYOUTS[id].use}
              </option>
            ))}
          </select>
        </label>
        <label>
          Size
          <select
            value={state.size}
            onChange={(event) => setState({ ...state, size: event.target.value as Size })}
          >
            {SIZES.map((size) => (
              <option key={size} value={size}>
                {size.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
      </form>
      <div className="stages-shell">
        <DialogHost>
          <ShellFrame
            workspaceLabel="Workspace"
            workspace={null}
            stageLabel={title}
            stage={
              <StageFrame title={title} secondary={use}>
                <Body
                  key={state.layout}
                  layout={state.layout}
                  step={step}
                  setStep={setStep}
                  shown={shown}
                />
              </StageFrame>
            }
            rail={
              <RailFrame
                label="Navigation"
                home={{ label: 'Home', icon: 'topology-star-3', run: () => {}, current: false }}
                leave={{ kind: 'close', label: `Close ${title}`, run: () => {} }}
                foot={[{ id: 'settings', label: 'Settings', icon: 'settings', run: () => {} }]}
              />
            }
            peek={<PeekFrame navLabel="Sections" toolbarLabel="Actions" slots={slots} />}
            peekIsEmpty={peekIsEmpty(0, slots)}
            anchor={
              <AnchorBar
                label="Search"
                context={title}
                clearLabel="Clear"
                moreLabel="More"
                emptyLabel="No matches"
                providers={[]}
                open={search.open}
                inputRef={search.input}
                onOpenChange={search.onOpenChange}
                onChoose={() => true}
              />
            }
          />
        </DialogHost>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Stages />
  </StrictMode>,
);
