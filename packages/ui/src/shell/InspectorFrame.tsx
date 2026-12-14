import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type UIEvent,
} from 'react';
import { SectionHeading } from '../feedback';
import { Splitter } from '../Splitter';
import { clampSize } from '../split-math';
import { focusAfterCommit, takesFocus } from './focus-return';

export type InspectorPart = { id: string; label: string; body: ReactNode };
export type InspectorMode = 'peek' | 'fixed';

/** A section's body scrolls on its own; when it does, the keyboard can reach it (WCAG 2.1.1) and it reports how far it is scrolled. */
function InspectorBody({
  children,
  onScroll,
}: {
  children: ReactNode;
  onScroll: (value: number) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const body = element.current;
    if (!body) return;
    const measure = () => setScrolls(body.scrollHeight > body.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={element}
      className="shell-inspector-body"
      tabIndex={scrolls ? 0 : undefined}
      onScroll={(event) => {
        const body = event.currentTarget;
        const maximum = body.scrollHeight - body.clientHeight;
        onScroll(maximum <= 0 ? 1 : Math.max(0, Math.min(1, body.scrollTop / maximum)));
      }}
    >
      {children}
    </div>
  );
}

/**
 * The Inspector pane: one scrolling page per section, no scrollbar (LUN-12.25), one block per context that has been shown, so a context keeps its scroll
 * and state when the user comes back. It exists only in Workspaces (LUN-17.7); `ShellFrame` draws none under a Stage.
 */
export function InspectorFrame({
  label,
  resizeLabel,
  open,
  contexts,
  contextId,
  activeId,
  focusRequest = 0,
  jumpRequest = 0,
  size = null,
  onSize,
  onActive,
  onProgress,
}: {
  /** The accessible name of the pane. */
  label: string;
  /** The accessible name of the splitter on the pane's inner edge. */
  resizeLabel: string;
  open: boolean;
  contexts: Readonly<Record<string, readonly InspectorPart[]>>;
  contextId: string;
  activeId: string | null;
  /** Counts up each time a section icon is pressed: the section's heading takes focus (LUN-17.7, A48). */
  focusRequest?: number;
  /** Counts up each time a section is chosen from the Peek: the pane glides to it. Scrolling there by hand does not count. */
  jumpRequest?: number;
  /** The user's width, or null for the size's own. */
  size?: number | null;
  onSize?: (size: number | null) => void;
  /** Scrolling to another section selects it. Returning false puts the pane back (a draft that cannot be left). */
  onActive?: (id: string) => boolean | void | Promise<boolean | void>;
  /** Scroll position of a section's body, 0 to 1, for the Peek's line. */
  onProgress?: (id: string, value: number) => void;
}) {
  const pane = useRef<HTMLElement>(null);
  const uid = useId();
  const headings = useRef(new Map<string, HTMLHeadingElement>());
  const handledFocus = useRef(0);
  const handledJump = useRef(jumpRequest);
  const wasOpen = useRef(false);
  const moving = useRef(false);
  const tween = useRef(0);
  useEffect(() => () => cancelAnimationFrame(tween.current), []);
  /** One move to a page, once, without overshoot (LUN-9.4); at once under reduced motion (LUN-9.3). */
  const glide = (frame: HTMLElement, to: number) => {
    cancelAnimationFrame(tween.current);
    const from = frame.scrollTop;
    const ms = parseFloat(getComputedStyle(frame).getPropertyValue('--dur-panel')) || 0;
    if (from === to || ms <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame.scrollTo({ top: to, behavior: 'instant' });
      return;
    }
    // Snap would pull every step of the move to a page, so it rests while the move runs.
    moving.current = true;
    frame.style.scrollSnapType = 'none';
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      // Close to `--ease-std`: fast at first, then settling.
      frame.scrollTop = from + (to - from) * (1 - (1 - t) ** 4);
      if (t < 1) tween.current = requestAnimationFrame(step);
      else {
        frame.style.scrollSnapType = '';
        moving.current = false;
      }
    };
    tween.current = requestAnimationFrame(step);
  };
  const [visited, setVisited] = useState([contextId]);
  if (!visited.includes(contextId)) setVisited((current) => [...current, contextId]);
  // The limits are tokens on the frame (`--inspector-min`, `--inspector-max`); they are read where the frame is.
  const [bounds, setBounds] = useState({ min: 0, max: 0, now: 0 });
  useLayoutEffect(() => {
    const frame = pane.current;
    if (!open || !frame) return;
    const style = getComputedStyle(frame);
    const next = {
      min: parseFloat(style.minWidth) || 0,
      max: parseFloat(style.maxWidth) || 0,
      now: frame.offsetWidth,
    };
    setBounds((current) =>
      current.min === next.min && current.max === next.max && current.now === next.now
        ? current
        : next,
    );
  }, [open, size]);
  const sections = contexts[contextId] ?? [];
  const selected = sections.find((section) => section.id === activeId) ?? sections[0];
  const selectedId = selected?.id;
  // The selected page is always the one in view; a section chosen in the Peek glides there.
  useLayoutEffect(() => {
    const frame = pane.current;
    const first = !wasOpen.current;
    wasOpen.current = open;
    if (!open || !frame || !selectedId) return;
    const jumped = handledJump.current !== jumpRequest;
    handledJump.current = jumpRequest;
    const top = sections.findIndex((section) => section.id === selectedId) * frame.clientHeight;
    if (jumped && !first) glide(frame, top);
    else if (!moving.current) frame.scrollTo({ top, behavior: 'instant' });
    // `sections` is a new array on every render; its length and the selected id are what matter.
  }, [open, selectedId, sections.length, jumpRequest]);
  useEffect(() => {
    if (!open || !selected || focusRequest === handledFocus.current) return;
    handledFocus.current = focusRequest;
    focusAfterCommit(headings.current.get(`${contextId}:${selected.id}`) ?? null);
  }, [open, selected, focusRequest, contextId]);
  const onPaneScroll = (event: UIEvent<HTMLElement>) => {
    const height = event.currentTarget.clientHeight;
    if (height <= 0 || moving.current) return;
    const index = Math.max(
      0,
      Math.min(sections.length - 1, Math.round(event.currentTarget.scrollTop / height)),
    );
    const section = sections[index];
    if (!section || section.id === selected?.id) return;
    void Promise.resolve(onActive?.(section.id)).then((ready) => {
      if (ready === false && pane.current && selected)
        pane.current.scrollTo({
          top: sections.indexOf(selected) * pane.current.clientHeight,
          behavior: 'instant',
        });
    });
  };
  const headingRef = useCallback((key: string, element: HTMLHeadingElement | null) => {
    if (element) headings.current.set(key, element);
    else headings.current.delete(key);
  }, []);
  return (
    <>
      <aside
        ref={pane}
        className="shell-inspector-frame"
        aria-label={label}
        hidden={!open}
        tabIndex={0}
        onScroll={onPaneScroll}
      >
        {visited.map((context) => (
          <div key={context} className="shell-inspector-context" hidden={context !== contextId}>
            {(contexts[context] ?? []).map((part) => (
              <section
                key={part.id}
                className="shell-inspector-section"
                aria-labelledby={`${uid}-${context}-${part.id}`}
              >
                <header className="shell-inspector-head">
                  <SectionHeading
                    level={2}
                    id={`${uid}-${context}-${part.id}`}
                    tabIndex={-1}
                    ref={(element) => headingRef(`${context}:${part.id}`, element)}
                  >
                    {part.label}
                  </SectionHeading>
                </header>
                <InspectorBody onScroll={(value) => onProgress?.(part.id, value)}>
                  {part.body}
                </InspectorBody>
              </section>
            ))}
          </div>
        ))}
      </aside>
      {open && bounds.max > 0 && onSize && (
        <div className="shell-inspector-splitter">
          <Splitter
            label={resizeLabel}
            orientation="vertical"
            value={clampSize(bounds.now, bounds.min, bounds.max)}
            min={bounds.min}
            max={bounds.max}
            reverse
            onChange={onSize}
            onReset={() => onSize(null)}
          />
        </div>
      )}
    </>
  );
}

/**
 * The Inspector's state: which section shows, and whether it is open (LUN-12.24). In Peek mode a section icon opens it after the
 * dwell (`--dur-dwell`, 300 ms without a value) and a press or focus at once; it closes `--dur-leave` after the pointer leaves unless
 * focus is inside, on Esc and on a press outside. In Fixed mode it stays open (LUN-12.17). Focus goes back to where it was when the
 * Inspector opened.
 */
export function useInspectorPane({
  mode: chosen,
  sectionIds,
  enabled = true,
  initialOpen = false,
}: {
  mode: InspectorMode;
  /** The sections the current context offers; with none there is nothing to show, in Fixed mode too. */
  sectionIds: readonly string[];
  /** False while a Dialog is open: the pointer and outside presses leave the Inspector alone. */
  enabled?: boolean;
  /** Peek mode starts open (a picture of the open Inspector, or a restored session). */
  initialOpen?: boolean;
}) {
  const [inspected, setInspected] = useState(initialOpen);
  // LUN-12.5: in a window too narrow for it Fixed mode acts as Peek mode; the user's choice (LUN-12.17) stays as it was.
  const [fits, setFits] = useState(true);
  const mode: InspectorMode = chosen === 'fixed' && !fits ? 'peek' : chosen;
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const [jumpRequest, setJumpRequest] = useState(0);
  const composite = useRef<HTMLDivElement>(null);
  // The last element outside the Inspector and its Peek that had focus: opening from a section icon must not make the icon the place
  // to return to, because focusing a section icon opens its section again.
  const returnTo = useRef<HTMLElement | null>(null);
  // Two clocks: the dwell on a section icon, and the time the pointer may be away before the Inspector closes.
  const timer = useRef<number | undefined>(undefined);
  const dwelling = useRef<number | undefined>(undefined);
  const [chargingId, setChargingId] = useState<string | null>(null);
  /** A time token of the composite, in ms; 300 without a value. */
  const time = (name: string) => {
    const value = composite.current
      ? parseFloat(getComputedStyle(composite.current).getPropertyValue(name))
      : NaN;
    return Number.isFinite(value) ? value : 300;
  };
  const rest = () => {
    window.clearTimeout(dwelling.current);
    setChargingId(null);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(dwelling.current);
    },
    [],
  );
  useLayoutEffect(() => {
    const shell = composite.current?.closest<HTMLElement>('.shell');
    if (chosen !== 'fixed' || !shell) {
      setFits(true);
      return;
    }
    const measure = () => {
      // What the shell needs for Fixed mode: both insets and the Inspector, and a Workspace of two Inspector widths between them.
      const probe = document.createElement('div');
      probe.style.cssText =
        'position:absolute;visibility:hidden;width:calc(var(--workspace-inset) + var(--workspace-inspected-inset) + var(--stage-column-min))';
      shell.append(probe);
      const need = probe.getBoundingClientRect().width;
      probe.remove();
      setFits(shell.getBoundingClientRect().width >= need);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(shell);
    return () => observer.disconnect();
  }, [chosen]);
  const activeId = sectionIds.includes(sectionId ?? '') ? sectionId : (sectionIds[0] ?? null);
  const expanded = sectionIds.length > 0 && (mode === 'fixed' || inspected);
  const workArea = () =>
    composite.current
      ?.closest('.shell')
      ?.querySelector<HTMLElement>('main.shell-workspace:not([hidden], [inert])') ?? null;
  const back = () => {
    const target = returnTo.current;
    focusAfterCommit(target && takesFocus(target) ? target : workArea());
  };
  const show = (id: string) => {
    window.clearTimeout(timer.current);
    rest();
    setInspected(true);
    setSectionId(id);
    setJumpRequest((current) => current + 1);
  };
  const close = () => {
    window.clearTimeout(timer.current);
    rest();
    setInspected(false);
    back();
  };
  useEffect(() => {
    const remember = (event: FocusEvent) => {
      if (
        event.target instanceof HTMLElement &&
        !composite.current?.contains(event.target) &&
        !event.target.closest('.ui-popover, .shell-rail')
      )
        returnTo.current = event.target;
    };
    document.addEventListener('focusin', remember);
    return () => document.removeEventListener('focusin', remember);
  }, []);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (
        enabled &&
        mode === 'peek' &&
        inspected &&
        event.target instanceof Node &&
        !composite.current?.contains(event.target) &&
        !(
          event.target instanceof Element &&
          event.target.closest('[data-keeps-inspector], .ui-popover')
        )
      )
        setInspected(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [inspected, mode, enabled]);
  // Coming back into the Peek or the Inspector within the leave time keeps it open.
  useEffect(() => {
    const element = composite.current;
    if (!element) return;
    const stay = () => {
      if (inspected) window.clearTimeout(timer.current);
    };
    element.addEventListener('mouseenter', stay);
    return () => element.removeEventListener('mouseenter', stay);
  }, [inspected]);
  return {
    mode,
    expanded,
    activeId,
    focusRequest,
    /** Counts up each time a section is shown from its icon: the pane glides to it. */
    jumpRequest,
    /** The section icon whose dwell runs: it shows the line that fills. */
    chargingId,
    composite,
    close,
    /** For a section icon's pointer enter: after the dwell the section shows. */
    enter: (id: string) => {
      window.clearTimeout(timer.current);
      window.clearTimeout(dwelling.current);
      if (expanded && id === activeId) return;
      setChargingId(id);
      dwelling.current = window.setTimeout(() => show(id), time('--dur-dwell'));
    },
    /** For a section icon's pointer leave: the dwell stops and its line goes at once. */
    iconLeave: rest,
    /** For the composite's `onMouseLeave`: a Select's popover is outside the Inspector's box but part of its work. */
    leave: () => {
      if (!inspected || !enabled) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const inside = composite.current?.contains(document.activeElement);
        if (!inside && !document.activeElement?.closest('.ui-popover')) setInspected(false);
      }, time('--dur-leave'));
    },
    /** For the Peek's `onSelect`: a press (`focusHeading`) shows the section and moves focus to its heading; focus alone only shows it. */
    select: (id: string, focusHeading: boolean) => {
      show(id);
      if (focusHeading) setFocusRequest((current) => current + 1);
    },
    /** For the pane's `onActive`. */
    setActive: (id: string) => setSectionId(id),
    /** The Esc layer: Fixed mode answers while focus is inside, Peek mode while open (`useShellEsc`). */
    esc: {
      active: () =>
        expanded &&
        (mode === 'fixed'
          ? Boolean(composite.current?.contains(document.activeElement))
          : inspected),
      dismiss: () => (mode === 'fixed' ? back() : close()),
    },
  };
}
