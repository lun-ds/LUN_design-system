import { useState, type ReactNode } from 'react';
import {
  AnchorBar,
  InspectorFrame,
  NO_PEEK,
  PeekFrame,
  RailFrame,
  ShellFrame,
  WorkspacePath,
  useShellEsc,
  type InspectorPart,
  type PeekSection,
  type PeekSlots,
  type RailFootItem,
  type RailStep,
  type useInspectorPane,
} from '@lun-ds/ui';

type Section = InspectorPart & { icon: PeekSection['icon'] };

export function LabShell({
  path,
  pathAside,
  children,
  pane,
  sections = [],
  slots = NO_PEEK,
  steps,
  foot,
  railOverlay,
  stage,
  closeStage,
  anchor,
  bar,
  feedback,
  reach = 'inset',
}: {
  path: readonly string[];
  pathAside?: ReactNode;
  children: ReactNode;
  pane?: ReturnType<typeof useInspectorPane>;
  sections?: readonly Section[];
  slots?: PeekSlots;
  steps?: readonly RailStep[];
  foot?: readonly RailFootItem[];
  railOverlay?: ReactNode;
  stage?: ReactNode;
  closeStage?: () => void;
  anchor?: React.ComponentProps<typeof AnchorBar> & { show: () => void };
  /** A bar of the Lab's own in the Anchor's place (the Ask prototype). `overStage` keeps it over a Stage. */
  bar?: {
    node: ReactNode;
    label: string;
    open: boolean;
    show: () => void;
    dismiss: () => void;
    overStage?: boolean;
  };
  feedback?: ReactNode;
  /** LUN-12.33: `edge` lets the working surface reach the window's edges under Rail, Peek and Anchor (a 3D canvas). */
  reach?: 'inset' | 'edge';
}) {
  const [inspectorSize, setInspectorSize] = useState<number | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const title = path.at(-1) ?? 'Lab';
  const expanded = Boolean(pane?.expanded && !stage);
  const railTop =
    stage && closeStage
      ? { home: null, leave: { kind: 'close' as const, label: 'Close stage', run: closeStage } }
      : {
          home: {
            label: 'Lab home',
            icon: 'home' as const,
            current: false,
            run: () => location.assign('/lab.html'),
          },
        };
  const search = bar
    ? { ...bar, shown: !stage || Boolean(bar.overStage) }
    : anchor && {
        label: 'Search document',
        open: anchor.open,
        show: anchor.show,
        dismiss: () => anchor.onOpenChange(false, true),
        shown: !stage,
      };
  useShellEsc({
    search: search && { active: () => search.open && search.shown, dismiss: search.dismiss },
    inspector: !stage ? pane?.esc : undefined,
    stage: closeStage && { active: () => Boolean(stage), dismiss: closeStage },
  });

  return (
    <ShellFrame
      className="lab-shell"
      reach={reach}
      workspaceLabel={title}
      workspace={
        <div className="lab-workspace">
          <WorkspacePath parts={path} aside={pathAside} float={reach === 'edge'} />
          {children}
        </div>
      }
      stage={stage}
      stageLabel={stage ? `${title} stage` : undefined}
      rail={
        <>
          <RailFrame
            label={`${title} navigation`}
            {...railTop}
            branch={{ resizeLabel: 'Branch width' }}
            flow={false}
            steps={steps ?? []}
            foot={foot}
            search={search?.shown ? { label: search.label, run: search.show } : undefined}
          />
          {railOverlay}
        </>
      }
      peek={
        <PeekFrame
          sections={stage ? [] : sections}
          selectedId={pane?.activeId ?? undefined}
          open={expanded}
          navLabel="Inspector sections"
          toolbarLabel="View actions"
          slots={slots}
          progress={progress}
          chargingId={pane?.chargingId}
          onEnter={pane?.enter}
          onLeave={pane?.iconLeave}
          onSelect={pane?.select}
        />
      }
      inspector={
        pane &&
        sections.length > 0 && (
          <InspectorFrame
            label="Inspector"
            resizeLabel="Inspector width"
            open={expanded}
            contexts={{ lab: sections }}
            contextId="lab"
            activeId={pane.activeId}
            jumpRequest={pane.jumpRequest}
            focusRequest={pane.focusRequest}
            size={inspectorSize}
            onSize={setInspectorSize}
            onActive={pane.setActive}
            onProgress={(id, value) => setProgress((previous) => ({ ...previous, [id]: value }))}
          />
        )
      }
      inspectorMode={pane?.mode}
      inspected={expanded}
      inspectorSize={inspectorSize}
      compositeRef={pane?.composite}
      onCompositeLeave={pane?.leave}
      peekIsEmpty={
        (!pane || sections.length === 0 || Boolean(stage)) &&
        slots.actions.length === 0 &&
        !slots.commit &&
        !slots.remove
      }
      anchor={bar ? bar.node : anchor && <AnchorBar {...anchor} hidden={Boolean(stage)} />}
    >
      {feedback && <div className="lab-feedback">{feedback}</div>}
    </ShellFrame>
  );
}
