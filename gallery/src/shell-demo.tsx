import { useState } from 'react';
import {
  type RailFootItem,
  AnchorBar,
  Button,
  DialogHost,
  InspectorFrame,
  PeekFrame,
  RailFrame,
  ShellFrame,
  StageFrame,
  StageSingle,
  StatusList,
  StatusRow,
  duplicateRailIcons,
  peekIsEmpty,
  useAnchorSearch,
  useInspectorPane,
  useShellDialogs,
  useShellEsc,
  type InspectorMode,
  type PeekEmpty,
  type PeekSlots,
  type RailStep,
} from '../../packages/ui/src';

/** Text of the demo only; a product brings its own. */
const COPY = {
  navigation: 'Navigation',
  home: 'Home',
  workspace: 'Workspace',
  search: 'Search',
  clear: 'Clear',
  more: 'More',
  noMatches: 'No matches',
  peek: 'Sections',
  peekActions: 'Actions',
  resize: 'Resize the Inspector',
};
export type StageId = 'settings' | 'plugins' | 'account' | 'export';
const TITLES: Record<StageId, string> = {
  settings: 'Settings',
  plugins: 'Add-ons',
  account: 'Account',
  export: 'Export',
};
const SECTIONS = [
  { id: 'details', label: 'Details', icon: 'info-circle' },
  { id: 'timing', label: 'Timing', icon: 'clock' },
  { id: 'review', label: 'Review', icon: 'eye' },
] as const;
const lines = (n: number) => Array.from({ length: n }, (_, i) => `Line ${i + 1}`);

export type Scenario = {
  mode?: InspectorMode;
  /** Peek mode starts with the Inspector open. */
  open?: boolean;
  stages?: readonly StageId[];
  empty?: PeekEmpty;
  /** The Workspace has no sections, no Peek actions: an empty Peek. */
  bare?: boolean;
  /** A mandatory step (A36a): no Rail top, Esc does nothing at this level. */
  mandatory?: boolean;
  /** An emergency stop at the very foot of the Rail (LUN-12.39), a global command that a Dialog never covers. */
  stop?: boolean;
};

function Ask() {
  const dialogs = useShellDialogs();
  return (
    <Button
      onPress={() => {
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
      }}
    >
      Close project
    </Button>
  );
}

function Frame({ scenario }: { scenario: Scenario }) {
  const [stack, setStack] = useState<readonly StageId[]>(scenario.stages ?? []);
  const stage = stack.at(-1) ?? null;
  const dialogs = useShellDialogs();
  const search = useAnchorSearch();
  // A Stage has no Inspector sections (LUN-17.7): its Peek holds its actions and commit only.
  const sections = scenario.bare || stage ? [] : SECTIONS;
  const pane = useInspectorPane({
    mode: scenario.mode ?? 'peek',
    sectionIds: sections.map((section) => section.id),
    enabled: !dialogs?.open,
    initialOpen: scenario.open,
  });
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [size, setSize] = useState<number | null>(null);
  const [added, setAdded] = useState(0);
  const [latched, setLatched] = useState(false);
  const push = (id: StageId) => setStack((current) => [...current, id]);
  const pop = () => setStack((current) => current.slice(0, -1));
  useShellEsc({
    search: search.esc,
    inspector: pane.esc,
    stage: { active: () => stack.length > 0 && !scenario.mandatory, dismiss: pop },
  });
  const peekSlots: PeekSlots = stage
    ? {
        actions: [
          { id: 'more', label: 'Add a row', icon: 'plus', run: () => setAdded((n) => n + 1) },
        ],
        commit: { label: 'Apply', icon: 'check', run: () => setStack([]) },
        remove: null,
      }
    : scenario.bare
      ? { actions: [], commit: null, remove: null }
      : {
          actions: [
            { id: 'add', label: 'Add', icon: 'plus', run: () => setAdded((n) => n + 1) },
            { id: 'copy', label: 'Duplicate', icon: 'file', run: () => {} },
          ],
          commit: { label: 'Apply', icon: 'check', run: () => {} },
          remove: { label: 'Delete', icon: 'trash', run: () => {} },
        };
  const [format, setFormat] = useState('csv');
  const steps: RailStep[] =
    stage === 'export'
      ? [
          {
            id: 'format',
            label: 'Format',
            icon: 'table',
            run: () => {},
            choices: [
              { id: 'csv', label: 'CSV', selected: format === 'csv', run: () => setFormat('csv') },
              {
                id: 'json',
                label: 'JSON',
                selected: format === 'json',
                run: () => setFormat('json'),
              },
            ],
          },
          { id: 'target', label: 'Target', icon: 'folder', run: () => {} },
        ]
      : [];
  const below = stack.at(-2);
  const common = { steps, search: { label: COPY.search, run: search.show } };
  const rail = scenario.mandatory
    ? // A mandatory step allows nothing else: no Home, no Back or Close, no bottom block (A36a).
      { ...common, mandatory: true as const }
    : {
        ...common,
        home: {
          label: COPY.home,
          icon: 'topology-star-3' as const,
          run: () => setStack([]),
          current: stack.length === 0,
        },
        leave: below
          ? { kind: 'back' as const, label: `Back to ${TITLES[below]}`, run: pop }
          : stage
            ? { kind: 'close' as const, label: `Close ${TITLES[stage]}`, run: pop }
            : null,
        foot: (
          [
            ['plugins', 'puzzle'],
            ['account', 'user-circle'],
            ['settings', 'settings'],
          ] as const
        )
          .map(([id, icon]): RailFootItem => ({
            id,
            label: TITLES[id],
            icon,
            selected: stage === id,
            run: () => setStack([id]),
          }))
          .concat(
            scenario.stop
              ? [
                  {
                    id: 'stop',
                    label: latched ? 'Reset the emergency stop' : 'Emergency stop',
                    icon: 'alert-circle' as const,
                    selected: false,
                    run: () => setLatched((was) => !was),
                    global: true,
                    tone: 'danger' as const,
                    engaged: latched,
                    group: 'stop',
                  },
                ]
              : [],
          ),
      };
  const duplicates = duplicateRailIcons(rail);
  const contexts = {
    workspace: sections.map((section) => ({
      id: section.id,
      label: section.label,
      body: (
        <StatusList>
          {lines(section.id === 'details' ? 3 : 14).map((line) => (
            <StatusRow key={line} label={line} value={String(added)} />
          ))}
        </StatusList>
      ),
    })),
  };
  return (
    <ShellFrame
      workspaceLabel={COPY.workspace}
      stageLabel={stage ? TITLES[stage] : undefined}
      stageDepth={stack.length}
      stage={
        stage && (
          <StageFrame title={TITLES[stage]}>
            <StageSingle>
              <p data-duplicate-icons={duplicates.join(',')}>Rows added: {added}</p>
              {stage === 'settings' && (
                <Button onPress={() => push('account')}>Open Account</Button>
              )}
            </StageSingle>
          </StageFrame>
        )
      }
      rail={
        <RailFrame
          label={COPY.navigation}
          branch={{ resizeLabel: 'Resize the Branch' }}
          {...rail}
        />
      }
      workspace={
        <>
          <h1 className="shell-demo-title">Atlas</h1>
          <Ask />
          <p>Rows added: {added}</p>
        </>
      }
      peek={
        <PeekFrame
          sections={sections}
          selectedId={pane.activeId ?? undefined}
          open={pane.expanded}
          progress={progress}
          navLabel={COPY.peek}
          toolbarLabel={COPY.peekActions}
          slots={peekSlots}
          onEnter={pane.enter}
          onLeave={pane.iconLeave}
          chargingId={pane.chargingId}
          onSelect={pane.select}
        />
      }
      inspector={
        <InspectorFrame
          label={sections.find((section) => section.id === pane.activeId)?.label ?? 'Details'}
          resizeLabel={COPY.resize}
          open={pane.expanded}
          contexts={contexts}
          contextId="workspace"
          activeId={pane.activeId}
          focusRequest={pane.focusRequest}
          jumpRequest={pane.jumpRequest}
          size={size}
          onSize={setSize}
          onActive={(id) => pane.setActive(id)}
          onProgress={(id, value) => setProgress((current) => ({ ...current, [id]: value }))}
        />
      }
      inspected={pane.expanded}
      inspectorMode={pane.mode}
      inspectorSize={size}
      compositeRef={pane.composite}
      onCompositeLeave={pane.leave}
      peekEmpty={scenario.empty}
      peekIsEmpty={peekIsEmpty(stage ? 0 : sections.length, peekSlots)}
      anchor={
        <AnchorBar
          label={COPY.search}
          context={stage ? TITLES[stage] : COPY.workspace}
          clearLabel={COPY.clear}
          moreLabel={COPY.more}
          emptyLabel={COPY.noMatches}
          providers={[
            {
              id: 'ws',
              label: COPY.workspace,
              query: (text) =>
                ['Atlas', 'Harbour', 'Tower']
                  .filter((name) => name.toLowerCase().includes(text.toLowerCase()))
                  .map((name) => ({ id: name, label: name })),
            },
            {
              id: 'cmd',
              label: 'Commands',
              query: (text) =>
                (['settings', 'plugins'] as const)
                  .filter((id) => TITLES[id].toLowerCase().includes(text.toLowerCase()))
                  .map((id) => ({ id, label: `Open ${TITLES[id]}` })),
            },
          ]}
          open={search.open}
          inputRef={search.input}
          onOpenChange={search.onOpenChange}
          onChoose={(id) => {
            if (id === 'settings' || id === 'plugins') push(id);
            search.setOpen(false);
            return true;
          }}
        />
      }
    />
  );
}

export function ShellDemo({ scenario }: { scenario: Scenario }) {
  return (
    <DialogHost>
      <Frame scenario={scenario} />
    </DialogHost>
  );
}
