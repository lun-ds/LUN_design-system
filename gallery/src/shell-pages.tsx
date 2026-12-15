import { themeQuery } from './theme';
import { useState, type ReactNode } from 'react';
import {
  AnchorBar,
  Button,
  DialogHost,
  InspectorFrame,
  PeekFrame,
  RailFrame,
  type RailFrameProps,
  useAnchorSearch,
  useInspectorPane,
  useShellDialogs,
  type PeekSlots,
} from '../../packages/ui/src';
import { useEffect } from 'react';
import type { Specimen } from './pages';

type Entry = { id: string; specimens: Specimen[] };
const noop = () => {};

/** A whole shell in its own document, so that its landmarks, Esc and focus are those of a window. */
function ShellWindow({ scenario, title }: { scenario: string; title: string }) {
  const size = document.documentElement.dataset.density ?? 's';
  return (
    <iframe title={title} src={`/shell.html?scenario=${scenario}&size=${size}${themeQuery}`} />
  );
}

/** A frame part on its own, in a box that stands for the window. */
function Box({
  width = 280,
  height = 380,
  children,
}: {
  width?: number;
  height?: number;
  children: ReactNode;
}) {
  return (
    <div className="shell gallery-box" style={{ width, height }}>
      {children}
    </div>
  );
}

const rail = (extra: Partial<Extract<RailFrameProps, { home: { label: string } }>> = {}) => (
  <RailFrame
    label="Navigation"
    home={{ label: 'Home', icon: 'topology-star-3', run: noop, current: false }}
    search={{ label: 'Search', run: noop }}
    branch={{ resizeLabel: 'Resize the Branch' }}
    steps={extra.steps ?? []}
    foot={[
      { id: 'plugins', label: 'Add-ons', icon: 'puzzle', run: noop },
      { id: 'account', label: 'Account', icon: 'user-circle', run: noop },
      { id: 'settings', label: 'Settings', icon: 'settings', run: noop },
    ]}
    {...extra}
  />
);

const sections = [
  { id: 'details', label: 'Details', icon: 'info-circle' },
  { id: 'timing', label: 'Timing', icon: 'clock' },
  { id: 'review', label: 'Review', icon: 'eye' },
] as const;
const full: PeekSlots = {
  actions: [
    { id: 'add', label: 'Add', icon: 'plus', run: noop },
    { id: 'copy', label: 'Duplicate', icon: 'file', run: noop },
  ],
  commit: { label: 'Apply', icon: 'check', run: noop },
  remove: { label: 'Delete', icon: 'trash', run: noop },
};

function InspectorBox() {
  const pane = useInspectorPane({
    mode: 'fixed',
    sectionIds: sections.map((section) => section.id),
  });
  const [progress, setProgress] = useState<Record<string, number>>({});
  return (
    <div
      className="shell gallery-box"
      style={{ width: 520, height: 380 }}
      data-inspected
      data-inspector-mode="fixed"
    >
      <div ref={pane.composite} className="shell-composite">
        <PeekFrame
          sections={sections}
          selectedId={pane.activeId ?? undefined}
          open
          progress={progress}
          navLabel="Sections"
          toolbarLabel="Actions"
          slots={full}
          chargingId={pane.chargingId}
          onEnter={pane.enter}
          onLeave={pane.iconLeave}
          onSelect={pane.select}
        />
        <InspectorFrame
          label="Inspector"
          resizeLabel="Resize the Inspector"
          open
          contexts={{
            work: sections.map((section) => ({
              id: section.id,
              label: section.label,
              body: (
                <p>
                  {section.label}: {'text '.repeat(60)}
                </p>
              ),
            })),
          }}
          contextId="work"
          activeId={pane.activeId}
          focusRequest={pane.focusRequest}
          jumpRequest={pane.jumpRequest}
          onActive={pane.setActive}
          onProgress={(id, value) => setProgress((current) => ({ ...current, [id]: value }))}
        />
      </div>
    </div>
  );
}

function AnchorBox({ open, matches = true }: { open?: boolean; matches?: boolean }) {
  const search = useAnchorSearch();
  return (
    <div className="shell gallery-box" style={{ width: 520, height: 280 }}>
      {rail()}
      <AnchorBar
        label="Search"
        context="Workspace"
        category={matches ? 'system' : 'field'}
        clearLabel="Clear"
        moreLabel="More"
        emptyLabel="No matches"
        providers={[
          {
            id: 'ws',
            label: 'Workspace',
            query: () =>
              matches
                ? [
                    { id: 'a', label: 'Atlas' },
                    { id: 'h', label: 'Harbour' },
                  ]
                : [],
          },
        ]}
        open={open ?? search.open}
        inputRef={search.input}
        onOpenChange={search.onOpenChange}
        onChoose={() => true}
      />
    </div>
  );
}

function DialogDemo({ auto }: { auto?: boolean }) {
  const dialogs = useShellDialogs();
  const ask = () =>
    void dialogs?.show({
      title: 'Close with unsaved changes?',
      body: 'The changes to this project are not saved.',
      cancelLabel: 'Cancel',
      failureMessage: 'It did not work.',
      emphasised: 'save',
      answers: [
        { id: 'discard', label: "Don't save", tone: 'danger' },
        { id: 'save', label: 'Save' },
      ],
    });
  useEffect(() => {
    if (auto) ask();
    // The Dialog opens once, when the view is shown.
  }, []);
  return <Button onPress={ask}>Close project</Button>;
}

export const SHELL_SPECIMENS: Entry[] = [
  {
    id: 'shell-frame',
    specimens: [
      ['Workspace, Inspector closed (Peek mode)', 'workspace-closed'],
      ['Workspace, Inspector open from the Peek', 'workspace-peek-open'],
      ['Workspace, Inspector open in Fixed mode', 'workspace-fixed'],
      ['Stage over a Workspace: Home, then Back', 'stage-over-workspace'],
      ['Stage with nothing below: Home, then Close', 'stage-alone'],
      ['Mandatory step: no Rail top, Esc does nothing (A36a)', 'stage-mandatory'],
      ['An emergency stop at the foot: a Dialog never covers it (LUN-12.39)', 'dialog-stop'],
    ].map(([label, scenario]) => ({
      label,
      wide: true,
      tall: true,
      cells: { rest: () => <ShellWindow scenario={scenario} title={label} /> },
    })),
  },
  {
    id: 'rail-frame',
    specimens: [
      {
        label: 'Start view: Home is the current item',
        cells: {
          rest: () => (
            <Box width={520}>
              {rail({
                home: { label: 'Home', icon: 'topology-star-3', run: noop, current: true },
                actions: [{ id: 'new', label: 'New project', icon: 'plus', run: noop }],
              })}
            </Box>
          ),
        },
      },
      {
        label: 'Stage over a Stage: Home, Back, steps and a group',
        cells: {
          rest: () => (
            <Box width={520}>
              {rail({
                leave: { kind: 'back', label: 'Back to Settings', run: noop },
                steps: [
                  {
                    id: 'format',
                    label: 'Format',
                    icon: 'table',
                    run: noop,
                    choices: [
                      { id: 'csv', label: 'CSV', selected: true, run: noop },
                      { id: 'json', label: 'JSON', run: noop },
                    ],
                  },
                  { id: 'target', label: 'Target', icon: 'folder', run: noop, next: true },
                ],
              })}
            </Box>
          ),
        },
      },
      {
        label: 'Stage with steps: done, selected, upcoming joined by the flow line',
        cells: {
          rest: () => (
            <Box width={520}>
              {rail({
                leave: { kind: 'close', label: 'Close Export', run: noop },
                steps: [
                  { id: 'select', label: 'Select', icon: 'table', run: noop, done: true },
                  { id: 'queue', label: 'Queue', icon: 'folder', run: noop, done: true },
                  { id: 'check', label: 'Check', icon: 'eye', run: noop, selected: true },
                  { id: 'export', label: 'Export', icon: 'file', run: noop },
                ],
              })}
            </Box>
          ),
        },
      },
      {
        label: 'Stage with nothing below: Home, Close',
        cells: {
          rest: () => (
            <Box width={520}>
              {rail({
                leave: { kind: 'close', label: 'Close Settings', run: noop },
                foot: [
                  {
                    id: 'settings',
                    label: 'Settings',
                    icon: 'settings',
                    run: noop,
                    selected: true,
                  },
                ],
              })}
            </Box>
          ),
        },
      },
      {
        label:
          'A latched stop: filled in the danger colour, its icon inverted; the same item resets (LUN-12.39)',
        cells: {
          rest: () => (
            <Box width={520}>
              {rail({
                foot: [
                  { id: 'plugins', label: 'Add-ons', icon: 'puzzle', run: noop, group: 'places' },
                  {
                    id: 'settings',
                    label: 'Settings',
                    icon: 'settings',
                    run: noop,
                    group: 'places',
                  },
                  {
                    id: 'stop',
                    label: 'Reset the emergency stop',
                    icon: 'alert-circle',
                    run: noop,
                    group: 'stop',
                    global: true,
                    tone: 'danger',
                    engaged: true,
                  },
                ],
              })}
            </Box>
          ),
        },
      },
      {
        label: 'Groups and global commands: places, then start, then stop (LUN-12.39, LUN-12.40)',
        cells: {
          rest: () => (
            <Box width={520}>
              {rail({
                foot: [
                  { id: 'plugins', label: 'Add-ons', icon: 'puzzle', run: noop, group: 'places' },
                  {
                    id: 'settings',
                    label: 'Settings',
                    icon: 'settings',
                    run: noop,
                    group: 'places',
                  },
                  {
                    id: 'run',
                    label: 'Start',
                    icon: 'player-play',
                    run: noop,
                    group: 'run',
                    global: true,
                  },
                  {
                    id: 'stop',
                    label: 'Emergency stop',
                    icon: 'alert-circle',
                    run: noop,
                    group: 'stop',
                    global: true,
                    tone: 'danger',
                  },
                ],
              })}
            </Box>
          ),
        },
      },
      {
        label:
          "A Stage's parts that do not fit: Close on top without Home, no flow line; the parts scroll, the foot stays",
        cells: {
          rest: () => (
            <Box width={520} height={420}>
              <RailFrame
                label="Navigation"
                home={null}
                leave={{ kind: 'close', label: 'Close Settings', run: noop }}
                flow={false}
                steps={(
                  [
                    ['account', 'Account', 'user-circle'],
                    ['display', 'Display', 'palette'],
                    ['language', 'Language', 'language'],
                    ['shortcuts', 'Shortcuts', 'keyboard'],
                    ['users', 'Users', 'users'],
                    ['devices', 'Devices', 'devices'],
                    ['compute', 'Compute', 'cpu'],
                    ['update', 'Update', 'refresh'],
                    ['network', 'Network', 'wifi'],
                    ['about', 'About', 'info-circle'],
                  ] as const
                ).map(([id, label, icon]) => ({
                  id,
                  label,
                  icon,
                  run: noop,
                  selected: id === 'display',
                }))}
                foot={[
                  {
                    id: 'settings',
                    label: 'Settings',
                    icon: 'settings',
                    run: noop,
                    group: 'places',
                    selected: true,
                  },
                  {
                    id: 'run',
                    label: 'Start',
                    icon: 'player-play',
                    run: noop,
                    group: 'run',
                    global: true,
                  },
                  {
                    id: 'stop',
                    label: 'Emergency stop',
                    icon: 'alert-circle',
                    run: noop,
                    group: 'stop',
                    global: true,
                    tone: 'danger',
                  },
                ]}
              />
            </Box>
          ),
        },
      },
    ],
  },
  {
    id: 'peek-frame',
    specimens: [
      {
        label: 'Workspace: sections, actions, commit, remove',
        cells: {
          rest: () => (
            <Box width={120} height={400}>
              <div className="shell-composite">
                <PeekFrame
                  sections={sections}
                  navLabel="Sections"
                  toolbarLabel="Actions"
                  slots={full}
                />
              </div>
            </Box>
          ),
        },
      },
      {
        label: 'Stage: actions only, no sections',
        cells: {
          rest: () => (
            <Box width={120}>
              <div className="shell-composite">
                <PeekFrame
                  navLabel="Sections"
                  toolbarLabel="Actions"
                  slots={{ actions: full.actions, commit: null, remove: null }}
                />
              </div>
            </Box>
          ),
        },
      },
      {
        label: 'Actions in groups (LUN-12.40)',
        cells: {
          rest: () => (
            <Box width={120}>
              <div className="shell-composite">
                <PeekFrame
                  navLabel="Sections"
                  toolbarLabel="Actions"
                  slots={{
                    actions: [
                      { id: 'add', label: 'Add', icon: 'plus', run: noop, group: 'edit' },
                      { id: 'copy', label: 'Duplicate', icon: 'file', run: noop, group: 'edit' },
                      { id: 'export', label: 'Export', icon: 'download', run: noop, group: 'file' },
                    ],
                    commit: null,
                    remove: null,
                  }}
                />
              </div>
            </Box>
          ),
        },
      },
      ...(['card', 'quiet', 'wide'] as const).map((value) => ({
        label: `Empty Peek, switch ${value}${value === 'wide' ? ' (the default)' : ''}`,
        wide: true,
        cells: {
          rest: () => <ShellWindow scenario={`empty-${value}`} title={`Empty Peek, ${value}`} />,
        },
      })),
    ],
  },
  {
    id: 'inspector-frame',
    specimens: [
      {
        label: 'Fixed, with its Peek: the commit and the trash are bars across it (LUN-12.15)',
        cells: { rest: () => <InspectorBox /> },
      },
    ],
  },
  {
    id: 'anchor-bar',
    specimens: [
      {
        label: 'Closed: at size XS the Rail shows a search icon until it opens',
        cells: { rest: () => <AnchorBox />, 'open-search': () => <AnchorBox open /> },
      },
      {
        label: 'Taken, nothing found',
        cells: { 'open-search': () => <AnchorBox open matches={false} /> },
      },
    ],
  },
  {
    id: 'dialog-host',
    specimens: [
      {
        label: 'Dialog with three answers: Cancel, Don’t save, Save (emphasised)',
        cells: {
          rest: () => (
            <DialogHost>
              <DialogDemo />
            </DialogHost>
          ),
          'open-dialog': () => (
            <DialogHost>
              <DialogDemo auto />
            </DialogHost>
          ),
        },
      },
    ],
  },
];
