import { useState } from 'react';
import {
  Button,
  Checkbox,
  EmptyState,
  IconButton,
  JobQueue,
  PersonRow,
  Select,
  ShortcutField,
  StageDetail,
  StageFrame,
  StageGroup,
  StagePreview,
  StageSection,
  StageSections,
  Switch,
  StatusList,
  StatusRow,
  TextField,
  Toast,
  ValueList,
  useShellDialogs,
  type IconName,
} from '@lun-ds/ui';
import { LabShell } from './lab-shell';

type JobState = 'running' | 'waiting' | 'done' | 'failed';
type Job = {
  id: string;
  name: string;
  path: string;
  work: string;
  icon: IconName;
  state: JobState;
  /** Percent; null while a running job has no reliable figure (BJ1). */
  progress: number | null;
  /** The time line under the name: when it started and about when it ends, or when it finished or failed and why. */
  when: string;
};
const ORDER: readonly JobState[] = ['running', 'waiting', 'done', 'failed'];
const BATCH: readonly Job[] = [
  {
    id: 'export',
    name: 'Harbor briefing',
    path: 'Documents / Reports',
    work: 'Export PDF',
    icon: 'file-description',
    state: 'running',
    progress: 72,
    when: 'Started 14:02 · About 3 min left',
  },
  {
    id: 'transcript',
    name: 'Dockside interview',
    path: 'Media / Interviews',
    work: 'Transcribe audio',
    icon: 'microphone',
    state: 'running',
    progress: 24,
    when: 'Started 14:05 · About 11 min left',
  },
  {
    id: 'render',
    name: 'Episode 1',
    path: 'Media / Episodes',
    work: 'Render H.264',
    icon: 'movie',
    state: 'waiting',
    progress: 0,
    when: 'Waiting · starts after Harbor briefing',
  },
  {
    id: 'notes',
    name: 'Arrival notes',
    path: 'Documents / Field',
    work: 'Export PDF',
    icon: 'file-description',
    state: 'done',
    progress: 100,
    when: 'Done 13:58 · 2.4 MB',
  },
  {
    id: 'broll',
    name: 'Harbor b-roll',
    path: 'Media / Footage',
    work: 'Render H.264',
    icon: 'movie',
    state: 'failed',
    progress: 38,
    when: 'Failed 13:41 · The disk is full',
  },
];
const SCENARIOS = [
  { id: 'multiple', label: 'Measured batch' },
  { id: 'single', label: 'One measured job' },
  { id: 'activity', label: 'Activity without an estimate' },
];
const jobsFor = (scenario: string): readonly Job[] =>
  scenario === 'single'
    ? BATCH.slice(0, 1)
    : scenario === 'activity'
      ? BATCH.slice(0, 2).map((job) => ({
          ...job,
          progress: null,
          when: job.when.replace(/ · .*/, ' · Running'),
        }))
      : BATCH;

export function JobsLab() {
  const [scenario, setScenario] = useState('multiple');
  const [jobs, setJobs] = useState<readonly Job[]>(() => jobsFor('multiple'));
  const [undo, setUndo] = useState<{ message: string; jobs: readonly Job[] } | null>(null);
  const [open, setOpen] = useState(false);
  const change = (next: readonly Job[], message: string) => {
    setUndo({ message, jobs });
    setJobs(next);
  };
  const sorted = [...jobs].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));
  const running = jobs.filter(({ state }) => state === 'running');
  const finished = jobs.filter(({ state }) => state === 'done' || state === 'failed');
  const total =
    running.length === 0 || running.some(({ progress }) => progress === null)
      ? null
      : Math.round(running.reduce((sum, job) => sum + job.progress!, 0) / running.length);
  const description =
    running.length === 0
      ? `${finished.length} finished`
      : total === null
        ? `${running.length} jobs running`
        : `${running.length} ${running.length === 1 ? 'job' : 'jobs'}, ${total}% complete`;
  return (
    <LabShell
      path={['Harbor operations', 'Background jobs']}
      foot={
        jobs.length > 0
          ? [
              {
                id: 'jobs',
                label: `Background jobs, ${description}`,
                icon: 'clock',
                run: () => setOpen(true),
                ring: running.length > 0 ? total : undefined,
              },
            ]
          : []
      }
      slots={{
        actions:
          open && finished.length > 0
            ? [
                {
                  id: 'clear',
                  label: 'Clear finished',
                  icon: 'clear-all',
                  run: () =>
                    change(
                      jobs.filter((job) => !finished.includes(job)),
                      `${finished.length} finished ${finished.length === 1 ? 'job' : 'jobs'} cleared`,
                    ),
                },
              ]
            : [],
        commit: null,
        remove: null,
      }}
      feedback={
        undo && (
          <Toast
            actionLabel="Undo"
            onAction={() => {
              setJobs(undo.jobs);
              setUndo(null);
            }}
            dismissLabel="Dismiss"
            onDismiss={() => setUndo(null)}
          >
            {undo.message}
          </Toast>
        )
      }
      closeStage={() => setOpen(false)}
      stage={
        open && (
          <StageFrame title="Background jobs" secondary={jobs.length ? description : undefined}>
            {jobs.length ? (
              <JobQueue
                label="Jobs"
                jobs={sorted.map((job) => ({
                  id: job.id,
                  icon: job.icon,
                  name: job.name,
                  detail: `${job.work} · ${job.path}`,
                  time: job.when,
                  state: job.state,
                  value: job.progress,
                  valueText:
                    job.progress === null
                      ? 'Running'
                      : job.state === 'failed'
                        ? `Failed at ${job.progress}%`
                        : `${job.progress}%`,
                }))}
                progressLabel={(item) => `${item.name} progress`}
                renderAction={(item) => {
                  const job = jobs.find(({ id }) => id === item.id)!;
                  return job.state === 'running' || job.state === 'waiting' ? (
                    // A single job goes at once, with undo (LUN-12.14).
                    <IconButton
                      icon="x"
                      label={`Cancel ${job.name}`}
                      variant="text"
                      onPress={() =>
                        change(
                          jobs.filter(({ id }) => id !== job.id),
                          `${job.work} canceled`,
                        )
                      }
                    />
                  ) : job.state === 'done' ? (
                    <Button
                      aria-label={`Open ${job.name}`}
                      onPress={() => location.assign('/lab.html?view=write')}
                    >
                      Open
                    </Button>
                  ) : (
                    <Button
                      aria-label={`Retry ${job.name}`}
                      onPress={() =>
                        setJobs(
                          jobs.map((entry) =>
                            entry.id === job.id
                              ? {
                                  ...entry,
                                  state: 'waiting',
                                  progress: 0,
                                  when: 'Waiting · starts next',
                                }
                              : entry,
                          ),
                        )
                      }
                    >
                      Retry
                    </Button>
                  );
                }}
              />
            ) : (
              <EmptyState title="No jobs">
                Started jobs appear here until you clear them.
              </EmptyState>
            )}
          </StageFrame>
        )
      }
    >
      <div className="lab-centered">
        <section className="lab-scenario" aria-label="Lab scenario">
          <p className="lab-caption">Lab scenario · open the job entry at the foot of the Rail</p>
          <Select
            label="Job state"
            choices={SCENARIOS}
            value={scenario}
            onChange={(id) => {
              setScenario(id);
              setJobs(jobsFor(id));
              setUndo(null);
            }}
            showLabel
          />
        </section>
      </div>
    </LabShell>
  );
}

const PEOPLE: readonly {
  id: string;
  name: string;
  role: string;
  email: string;
  languages: Record<string, string>;
}[] = [
  {
    id: 'maya',
    name: 'Maya Laurent',
    role: 'Reviewer',
    email: 'maya@harbor.example',
    languages: { english: 'Native', french: 'Advanced' },
  },
  {
    id: 'elliot',
    name: 'Elliot Park',
    role: 'Editor',
    email: 'elliot@harbor.example',
    languages: { english: 'Native' },
  },
  {
    id: 'jordan',
    name: 'Jordan Lee',
    role: 'Translator',
    email: 'jordan@harbor.example',
    languages: { english: 'Advanced', german: 'Native' },
  },
];
const LEVELS = ['Native', 'Advanced', 'Intermediate', 'Basic'];
const LANGUAGES = ['English', 'German', 'French', 'Spanish'].map((label) => ({
  id: label.toLowerCase(),
  label,
  options: LEVELS,
}));
const UNITS = [
  {
    id: 'temperature',
    label: 'Temperature',
    help: 'Readings from the quay sensors.',
    options: ['°C', '°F'],
  },
  {
    id: 'distance',
    label: 'Distance',
    help: 'Lengths in drawings and the 3D model.',
    options: ['mm', 'cm', 'm', 'in'],
  },
  {
    id: 'weight',
    label: 'Weight',
    help: 'Loads on the cranes and the mounts.',
    options: ['kg', 'lb'],
  },
];
const APP_LANGUAGES = ['English', 'German', 'French'].map((label) => ({
  id: label.toLowerCase(),
  label,
}));
const COMMANDS = [
  { id: 'split', label: 'Split clip', help: 'Video editing', key: 'S' },
  { id: 'play', label: 'Play or pause', help: 'Video editing', key: 'Space' },
  { id: 'mark', label: 'Mark in', help: 'Video editing', key: 'I' },
];
const SETTINGS = [
  {
    id: 'general',
    label: 'General',
    icon: 'adjustments-horizontal',
    help: 'How the app behaves on this device',
  },
  { id: 'people', label: 'People', icon: 'users-group', help: 'Who works on the harbor projects' },
  { id: 'units', label: 'Units', icon: 'ruler-measure', help: 'How measures are shown' },
  { id: 'keys', label: 'Shortcuts', icon: 'keyboard', help: 'Keys for the commands you use most' },
  {
    id: 'display',
    label: 'Display',
    icon: 'layout',
    help: 'Text size and the Inspector, saved in the Peek',
  },
] as const satisfies readonly { id: string; label: string; icon: IconName; help: string }[];
type SettingsPage = (typeof SETTINGS)[number]['id'];
export function SettingsLab() {
  const [stage, setStage] = useState<SettingsPage | null>('general');
  const [general, setGeneral] = useState({ language: 'english', autosave: true, spelling: false });
  const [person, setPerson] = useState(PEOPLE[0]!.id);
  const [languages, setLanguages] = useState<Record<string, Record<string, string>>>(() =>
    Object.fromEntries(PEOPLE.map(({ id, languages }) => [id, languages])),
  );
  const [units, setUnits] = useState<Record<string, string>>({
    temperature: '°C',
    distance: 'mm',
    weight: 'kg',
  });
  const [keys, setKeys] = useState<Record<string, string>>(() =>
    Object.fromEntries(COMMANDS.map(({ id, key }) => [id, key])),
  );
  const [conflict, setConflict] = useState<{ command: string; key: string; taken: string } | null>(
    null,
  );
  // LUN-17.14: a visible setting shows live and changes the app only when it is saved in the Peek.
  const [display, setDisplay] = useState({ larger: false, wide: false });
  const [draft, setDraft] = useState(display);
  const dialogs = useShellDialogs();
  const changed = draft.larger !== display.larger || draft.wide !== display.wide;
  const selected = PEOPLE.find(({ id }) => id === person)!;

  async function go(next: SettingsPage | null) {
    if (stage === 'display' && changed && dialogs) {
      const choice = await dialogs.show({
        title: 'Save the display changes?',
        body: 'The text size and the Inspector width change only when they are saved.',
        cancelLabel: 'Cancel',
        failureMessage: 'The display changes could not be saved.',
        answers: [
          { id: 'discard', label: 'Don’t save' },
          { id: 'save', label: 'Save' },
        ],
        emphasised: 'save',
      });
      if (choice === 'cancel' || choice === 'busy') return;
      if (choice === 'save') setDisplay(draft);
      else setDraft(display);
    }
    setStage(next);
  }

  return (
    <LabShell
      path={['Harbor operations', 'Settings']}
      steps={
        stage
          ? SETTINGS.map((item) => ({
              ...item,
              selected: stage === item.id,
              run: () => void go(item.id),
            }))
          : []
      }
      foot={[
        {
          id: 'settings',
          label: 'Settings',
          icon: 'settings',
          selected: stage !== null,
          run: () => setStage('general'),
        },
      ]}
      closeStage={() => void go(null)}
      slots={{
        actions: [],
        commit:
          stage === 'display' && changed
            ? { icon: 'check', label: 'Save display', run: () => setDisplay(draft) }
            : null,
        remove: null,
      }}
      stage={
        stage && (
          <StageFrame
            title={SETTINGS.find(({ id }) => id === stage)!.label}
            secondary={SETTINGS.find(({ id }) => id === stage)!.help}
          >
            {/* The approved Stage "Rows" (stages.html): name and help left, its switch or field right. */}
            {stage === 'general' && (
              <StageSections>
                <StageSection title="App language" help="The language of menus and messages.">
                  <Select
                    label="App language"
                    choices={APP_LANGUAGES}
                    value={general.language}
                    onChange={(language) => setGeneral({ ...general, language })}
                  />
                </StageSection>
                <StageSection
                  title="Save automatically"
                  help="A project is saved after every change."
                >
                  <Switch
                    aria-label="Save automatically"
                    isSelected={general.autosave}
                    onChange={(autosave) => setGeneral({ ...general, autosave })}
                  />
                </StageSection>
                <StageSection title="Check spelling" help="Text is checked while you type.">
                  <Switch
                    aria-label="Check spelling"
                    isSelected={general.spelling}
                    onChange={(spelling) => setGeneral({ ...general, spelling })}
                  />
                </StageSection>
              </StageSections>
            )}
            {stage === 'people' && (
              <StageDetail
                kind="lab-people"
                listLabel="People"
                list={PEOPLE.map((entry) => (
                  <PersonRow
                    key={entry.id}
                    name={entry.name}
                    role={entry.role}
                    selected={entry.id === person}
                    onPress={() => setPerson(entry.id)}
                  />
                ))}
              >
                {/* The approved contacts pattern (stages.html, "List and detail"): the person large, facts, a field. */}
                <header className="sl-profile-head">
                  <span className="sl-initials" data-size="large" aria-hidden="true">
                    {selected.name
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                  <div className="sl-row-text">
                    <h2 className="sl-name">{selected.name}</h2>
                    <p className="sl-help">{selected.role}</p>
                  </div>
                </header>
                <StatusList layout="columns">
                  <StatusRow label="Email" value={selected.email} />
                  <StatusRow
                    label="Languages"
                    value={String(Object.keys(languages[person]!).length)}
                  />
                </StatusList>
                <TextField
                  key={person}
                  label="Shown as"
                  labelPlacement="inside"
                  defaultValue={selected.name}
                />
                <StageGroup title="Languages">
                  <ValueList
                    label="Languages"
                    kinds={LANGUAGES}
                    values={languages[person]!}
                    onChange={(next) => setLanguages({ ...languages, [person]: next })}
                    addLabel="Add language"
                    removeLabel={(kind) => `Remove ${kind}`}
                  />
                </StageGroup>
              </StageDetail>
            )}
            {stage === 'units' && (
              <StageSections>
                {UNITS.map((unit) => (
                  <StageSection key={unit.id} title={unit.label} help={unit.help}>
                    <Select
                      label={unit.label}
                      choices={unit.options.map((option) => ({ id: option, label: option }))}
                      value={units[unit.id]!}
                      onChange={(value) => setUnits({ ...units, [unit.id]: value })}
                    />
                  </StageSection>
                ))}
              </StageSections>
            )}
            {stage === 'keys' && (
              <StageSections>
                {COMMANDS.map((command) => (
                  <StageSection key={command.id} title={command.label} help={command.help}>
                    <ShortcutField
                      label={command.label}
                      value={keys[command.id]!}
                      defaultValue={command.key}
                      conflict={
                        conflict?.command === command.id
                          ? { key: conflict.key, command: conflict.taken }
                          : undefined
                      }
                      onChange={(key) => {
                        const taken = COMMANDS.find(
                          ({ id }) => id !== command.id && keys[id] === key,
                        );
                        if (taken) setConflict({ command: command.id, key, taken: taken.label });
                        else {
                          setConflict(null);
                          setKeys({ ...keys, [command.id]: key });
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
                  </StageSection>
                ))}
              </StageSections>
            )}
            {stage === 'display' && (
              <StagePreview
                kind="lab-setting-preview"
                previewLabel="Live preview"
                optionsLabel="Display options"
                preview={
                  <div className="lab-display-preview">
                    <div className="lab-text-preview" data-large={draft.larger || undefined}>
                      <h2>Harbor briefing</h2>
                      <p>The crew meets at the east quay before departure.</p>
                    </div>
                    <div
                      className="lab-mini-shell"
                      data-wide={draft.wide || undefined}
                      aria-label={`Shell preview, ${draft.wide ? 'wide' : 'narrow'} Inspector`}
                    >
                      <span>Rail</span>
                      <span>Workspace</span>
                      <span>Inspector</span>
                    </div>
                  </div>
                }
                options={
                  <StageGroup title="Display">
                    <Checkbox
                      label="Larger text"
                      checked={draft.larger}
                      onChange={(larger) => setDraft({ ...draft, larger })}
                    />
                    <Checkbox
                      label="Wide Inspector"
                      checked={draft.wide}
                      onChange={(wide) => setDraft({ ...draft, wide })}
                    />
                  </StageGroup>
                }
              />
            )}
          </StageFrame>
        )
      }
    >
      <div className="lab-centered">
        <div className="lab-text-preview" data-large={display.larger || undefined}>
          <h2>Harbor briefing</h2>
          <p>
            Saved display settings apply here. Open Settings at the foot of the Rail to change them.
          </p>
        </div>
      </div>
    </LabShell>
  );
}
