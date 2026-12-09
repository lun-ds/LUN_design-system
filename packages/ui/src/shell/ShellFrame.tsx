import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { ReturnStack, focusAfterCommit, takesFocus } from './focus-return';
import { PEEK_EMPTY_DEFAULT, type PeekEmpty } from './peek-empty';
import { installFocusModality } from './focus-modality';

/**
 * The shell's layout (LUN-12): Rail on the left, Peek on the right, the Workspace between them, a Stage over the Workspace, the
 * Inspector beside the Peek and the Anchor at the bottom. It places the parts with the geometry tokens (`--rail-width`,
 * `--peek-width`, `--shell-edge`, `--workspace-inset`, `--workspace-anchor-bottom`), which change with `data-density` on `<html>`.
 * It fills its parent: the parent has a height (the app gives it the window, a gallery a box).
 *
 * A Stage has no Inspector (LUN-17.7): while `stage` is set the Inspector is not drawn and the Peek holds the Stage's actions.
 * Opening a Stage moves focus to its heading and closing one returns focus to where it opened from (LUN-17.7 note, A48).
 */
export function ShellFrame({
  rail,
  workspace,
  workspaceLabel,
  workspaceRef,
  stage,
  stageLabel,
  stageDepth = stage ? 1 : 0,
  stageBare = false,
  peek,
  inspector,
  inspected = false,
  inspectorMode = 'peek',
  inspectorSize = null,
  compositeRef,
  onCompositeLeave,
  peekEmpty = PEEK_EMPTY_DEFAULT,
  peekIsEmpty = false,
  anchor,
  reach = 'inset',
  children,
  className = '',
  style,
}: {
  rail: ReactNode;
  workspace: ReactNode;
  workspaceLabel: string;
  workspaceRef?: Ref<HTMLElement>;
  /** The Stage over the Workspace; its first level-1 heading takes focus when it opens. */
  stage?: ReactNode;
  stageLabel?: string;
  /** How many Stages are open, for focus return when one closes and another remains. */
  stageDepth?: number;
  /** A bare Stage fills to the bottom edge; hide the Anchor too (`AnchorBar` `hidden`). */
  stageBare?: boolean;
  peek: ReactNode;
  /** The Inspector pane (`InspectorFrame`); dropped while a Stage is open. */
  inspector?: ReactNode;
  /** The Inspector is open: the Peek widens by its width. Ignored under a Stage. */
  inspected?: boolean;
  /** In `peek` the Inspector lies over the Workspace and the Anchor, which keep their width (LUN-12.5); in `fixed` they give way. */
  inspectorMode?: 'peek' | 'fixed';
  /** The user's Inspector width in px, or null for the size's own. */
  inspectorSize?: number | null;
  compositeRef?: Ref<HTMLDivElement>;
  onCompositeLeave?: () => void;
  /** LUN-17.9: how an empty Peek looks, one value for the whole product. */
  peekEmpty?: PeekEmpty;
  peekIsEmpty?: boolean;
  /** The `AnchorBar`; the Workspace ends above it. */
  anchor?: ReactNode;
  /**
   * LUN-12.33: `inset` (default) keeps the Workspace between Rail, Peek and Anchor. `edge` lets the working surface reach the window's
   * edges under them, as a 3D canvas does; what must stay in reach keeps to `--workspace-safe-start/end/top/bottom`.
   */
  reach?: 'inset' | 'edge';
  /** Notices and the like, drawn over the frame. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const root = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLElement | null>(null);
  const stageNode = useRef<HTMLElement>(null);
  const stack = useRef(new ReturnStack<HTMLElement>());
  const depth = useRef(0);
  const open = Boolean(stage);
  useLayoutEffect(installFocusModality, []);
  useLayoutEffect(() => {
    const before = depth.current;
    depth.current = stageDepth;
    if (stageDepth > before) {
      // A Stage opened over what had focus: the Rail item, or something in the Workspace.
      const active = document.activeElement;
      stack.current.remember(
        active instanceof HTMLElement && active !== document.body ? active : work.current,
      );
    } else if (stageDepth < before) {
      const target = stack.current.recall(work.current);
      if (stageDepth === 0 && target && takesFocus(target)) focusAfterCommit(target);
      else if (stageDepth === 0) focusAfterCommit(work.current);
    }
    if (stageDepth === 0) stack.current.clear();
  }, [stageDepth]);
  // A48: the heading takes focus when a Stage opens or another Stage comes on top, and draws no ring.
  useLayoutEffect(() => {
    if (!open) return;
    const heading = stageNode.current?.querySelector<HTMLElement>('h1');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
    focusAfterCommit(heading);
  }, [open, stageDepth]);
  const styled =
    inspectorSize === null || !inspected
      ? style
      : ({ ...style, '--inspector-size': `${inspectorSize}px` } as CSSProperties);
  const shown = inspected && !open;
  return (
    <div
      ref={root}
      className={`shell ${className}`.trim()}
      style={styled}
      data-inspected={shown || undefined}
      data-reach={reach === 'edge' ? 'edge' : undefined}
      data-inspector-mode={inspectorMode}
      data-peek-empty={peekIsEmpty ? peekEmpty : undefined}
    >
      {rail}
      <main
        ref={(element) => {
          work.current = element;
          if (typeof workspaceRef === 'function') workspaceRef(element);
          else if (workspaceRef) workspaceRef.current = element;
        }}
        className="shell-workspace"
        aria-label={workspaceLabel}
        tabIndex={0}
        inert={open}
        aria-hidden={open || undefined}
      >
        {workspace}
      </main>
      {open && (
        <main
          ref={stageNode}
          className={`shell-workspace shell-stage${stageBare ? ' shell-stage-bare' : ''}`}
          aria-label={stageLabel}
          tabIndex={0}
        >
          {stage}
        </main>
      )}
      <div ref={compositeRef} className="shell-composite" onMouseLeave={onCompositeLeave}>
        {peek}
        {!open && inspector}
      </div>
      {children}
      {anchor}
    </div>
  );
}
