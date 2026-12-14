import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../Button';
import { SectionHeading } from '../feedback';
import { Icon, type IconName } from '../Icon';
import { ProgressRing } from '../ProgressRing';
import { Splitter } from '../Splitter';
import { FlowLine } from '../Stepper';
import { useShellDialogs } from './DialogHost';
import { withDividers } from './dividers';

/** A Rail item navigates (LUN-12.6); only a Stage it leads to can commit. */
export type RailAction = { id: string; label: string; icon: IconName; run: () => void };
/** LUN-17.6: Home is always the first item; `current` marks the start view itself. */
export type RailHome = { label: string; icon: IconName; run: () => void; current: boolean };
/** LUN-17.6: below Home, Back leads one layer down, or Close leaves when no layer is below. Esc does the same. */
export type RailLeave = { kind: 'back' | 'close'; label: string; run: () => void };
/** One choice of a step: one row in the Branch (LUN-12.27). */
export type RailChoice = { id: string; label: string; selected?: boolean; run: () => void };
/** A step of the current Stage; `next` lights it (Volcano) while no commit is ready (LUN-12.7). */
export type RailStep = RailAction & {
  selected?: boolean;
  next?: boolean;
  /** The step is finished: the line that leads to it is drawn in the text colour, and fills once when this becomes true (LUN-12.23). */
  done?: boolean;
  /** The choices open in the Branch beside the Rail's icons; the Rail needs `branch` then. */
  choices?: readonly RailChoice[];
};
/** A step without choices; a Rail whose steps are all of this type needs no `branch`. */
export type RailStepPlain = Omit<RailStep, 'choices'> & { choices?: undefined };
/** The Branch (LUN-12.27): the accessible name of its splitter, and the user's width when the product keeps it (LUN-17.18). */
export type RailBranch = {
  resizeLabel: string;
  /** The user's width, or null for the size's own (`--branch-width`). Without `onSize` the Rail keeps it for the session. */
  size?: number | null;
  onSize?: (size: number | null) => void;
};
/**
 * An item of the Rail's fixed bottom block; `selected` marks the one whose Stage is on top. Neighbours with different `group`s are kept
 * apart by a small divider (LUN-12.40). A global command (LUN-12.39) is a foot item in its own group at the bottom; `tone="danger"`
 * draws a stop in the danger colour, `pending` shows that it runs.
 */
export type RailFootItem = RailAction & {
  selected?: boolean;
  group?: string;
  tone?: 'danger';
  /**
   * A global command (LUN-12.39): starting or stopping a run, an emergency stop. It stands in its own group at the very foot, and
   * while a Dialog is open the group lifts over the scrim, at its place, and joins the Dialog's Tab ring.
   */
  global?: boolean;
  /** A stop that holds (an emergency stop that is latched): the item is filled in the danger colour, its icon inverted (LUN-12.39). */
  engaged?: boolean;
  pending?: boolean;
  /** BJ1: a ring around the icon: 0 to 100 for a measured value, `null` for work without a figure. Without it, no ring. The item stays pressable while it shows. */
  ring?: number | null;
};

const LEAVE_ICON = { back: 'arrow-left', close: 'x' } as const satisfies Record<
  RailLeave['kind'],
  IconName
>;

/** LUN-12.18: within one Rail an icon names one job. The icons that are used twice, if any; Back and Close keep their own. */
export function duplicateRailIcons(rail: {
  home?: Pick<RailHome, 'icon'> | null;
  leave?: Pick<RailLeave, 'kind'> | null;
  steps?: readonly Pick<RailAction, 'icon'>[];
  actions?: readonly Pick<RailAction, 'icon'>[];
  search?: unknown;
  foot?: readonly Pick<RailAction, 'icon'>[];
}): IconName[] {
  const icons: IconName[] = [
    ...(rail.home ? [rail.home.icon] : []),
    ...(rail.leave ? [LEAVE_ICON[rail.leave.kind]] : []),
    ...(rail.steps ?? []).map((item) => item.icon),
    ...(rail.actions ?? []).map((item) => item.icon),
    ...(rail.search ? (['search'] as const) : []),
    ...(rail.foot ?? []).map((item) => item.icon),
  ];
  return icons.filter((icon, index) => icons.indexOf(icon) !== index);
}

type RailFrameBase = {
  /** The accessible name of the navigation landmark. */
  label: string;
  actions?: readonly RailAction[];
  /** The Anchor's Rail icon, shown at size XS only. */
  search?: { label: string; run: () => void };
  foot?: readonly RailFootItem[];
  /**
   * The steps are a flow, each joined to the one above by a line (LUN-12.23); the default. `false`: they are the Stage's parts, equal
   * and in no order (a settings Stage's sections), drawn without the line.
   */
  flow?: boolean;
} & (
  | { steps?: readonly RailStepPlain[]; branch?: RailBranch }
  | { steps: readonly RailStep[]; branch: RailBranch }
);
/**
 * Home is required unless `mandatory` is set (LUN-17.19, A36a): during a mandatory step that allows nothing else the top of the
 * Rail (Home, Back and Close) is not drawn. The product also gives the step no Esc layer, so Esc does nothing at that level.
 * Over an open Stage a product may leave Home out (`home: null`): Back or Close is then the top item and leads home.
 */
export type RailFrameProps = RailFrameBase &
  (
    | {
        mandatory?: false;
        home: RailHome;
        /** Only when a Stage is open: `back` when another layer is below it, `close` when none is. */
        leave?: RailLeave | null;
      }
    | { mandatory?: false; home: null; leave: RailLeave }
    | { mandatory: true; home?: never; leave?: never }
  );

/**
 * The Rail (LUN-12, LUN-17.6): Home first, then Back or Close when a Stage is open, then the Stage's steps, the actions of the view,
 * and a fixed bottom block. It keeps its width (LUN-12.26): an item shows its name beside it after `--dur-dwell` (at once on keyboard
 * focus), and an item with choices fills a line on its outer edge, then opens the Branch beside the icons (LUN-12.27); a press opens
 * it at once. At size XS the search is an icon here until the Anchor opens (LUN-17.2). Every label comes from the caller.
 */
export function RailFrame(props: RailFrameProps) {
  const { label, steps = [], actions = [], search, foot = [], branch, flow = true } = props;
  const home = props.mandatory ? null : props.home;
  const leave = props.mandatory ? null : props.leave;
  const nav = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // what lies beyond the scrolling part's edges, so those edges fade.
  const [beyond, setBeyond] = useState({ above: false, below: false });
  const measure = () => {
    const area = scroller.current;
    if (!area) return;
    const above = area.scrollTop > 0;
    const below = area.scrollTop + area.clientHeight < area.scrollHeight - 1;
    setBeyond((was) => (was.above === above && was.below === below ? was : { above, below }));
  };
  useLayoutEffect(() => {
    const area = scroller.current;
    if (!area) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    for (const child of Array.from(area.children)) observer.observe(child);
    return () => observer.disconnect();
  });
  const uid = useId();
  const over = useShellDialogs()?.over ?? null;
  const globalBox = useRef<HTMLDivElement>(null);
  // Where the global commands stand, kept while no Dialog is open, so that they lift from the same place.
  const held = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!over && globalBox.current) held.current = globalBox.current.getBoundingClientRect();
  });
  const [openId, setOpenId] = useState<string | null>(null);
  const [chargingId, setChargingId] = useState<string | null>(null);
  const [namedId, setNamedId] = useState<string | null>(null);
  const dwelling = useRef<number | undefined>(undefined);
  const closing = useRef<number | undefined>(undefined);
  const intoBranch = useRef(false);
  /** A time token of the Rail, in ms; 300 without a value. */
  const time = (name: string) => {
    const value = nav.current
      ? parseFloat(getComputedStyle(nav.current).getPropertyValue(name))
      : NaN;
    return Number.isFinite(value) ? value : 300;
  };
  const rest = () => {
    window.clearTimeout(dwelling.current);
    setChargingId(null);
    setNamedId(null);
  };
  useEffect(
    () => () => {
      window.clearTimeout(dwelling.current);
      window.clearTimeout(closing.current);
    },
    [],
  );
  useEffect(() => {
    if (!openId) return;
    // Capture phase: this runs before the shell's own Esc order.
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      setOpenId(null);
      nav.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
    };
    // On `click`, not on press: closing on press would move what lies under the pointer before it is released.
    const press = (event: MouseEvent) => {
      if (!(event.target instanceof Node && nav.current?.contains(event.target))) setOpenId(null);
    };
    document.addEventListener('keydown', keydown, true);
    document.addEventListener('click', press, true);
    return () => {
      document.removeEventListener('keydown', keydown, true);
      document.removeEventListener('click', press, true);
    };
  }, [openId]);
  const enter = (key: string, hasChoices: boolean) => {
    window.clearTimeout(dwelling.current);
    window.clearTimeout(closing.current);
    setNamedId(null);
    setChargingId(null);
    if (hasChoices) {
      if (openId === key) return;
      setChargingId(key);
      dwelling.current = window.setTimeout(() => {
        setChargingId(null);
        setOpenId(key);
      }, time('--dur-dwell'));
    } else if (!openId)
      dwelling.current = window.setTimeout(() => setNamedId(key), time('--dur-dwell'));
  };
  const item = (
    key: string,
    entry: { label: string; icon: IconName; run: () => void },
    look: {
      selected?: boolean;
      lit?: boolean;
      danger?: boolean;
      engaged?: boolean;
      pending?: boolean;
      ring?: number | null;
    } = {},
  ) => (
    <Button
      key={key}
      aria-label={entry.label}
      aria-current={look.selected ? 'page' : undefined}
      variant={
        look.selected
          ? 'solid'
          : look.lit
            ? 'primary'
            : look.danger && look.engaged
              ? 'danger'
              : 'text'
      }
      data-engaged={(look.danger && look.engaged) || undefined}
      isPending={look.pending}
      className="shell-rail-item"
      data-named={namedId === key || undefined}
      onHoverStart={() => enter(key, false)}
      onHoverEnd={rest}
      onPress={() => {
        rest();
        entry.run();
      }}
    >
      <span className="shell-rail-icon">
        <Icon
          name={entry.icon}
          tone={look.danger && !look.engaged && !look.selected ? 'danger' : undefined}
        />
        {look.ring !== undefined && <ProgressRing value={look.ring} />}
      </span>
      {/* The name beside the item after the dwell. Its own text is hidden from a screen reader: the item has its accessible name. */}
      <span aria-hidden="true" className="shell-rail-label">
        {entry.label}
      </span>
    </Button>
  );
  const footItem = (entry: RailFootItem) =>
    item(`foot:${entry.id}`, entry, {
      selected: entry.selected,
      danger: entry.tone === 'danger',
      engaged: entry.engaged,
      pending: entry.pending,
      ring: entry.ring,
    });
  const group = (step: RailStep) => {
    const key = `step:${step.id}`;
    const open = openId === key;
    return (
      <div className="shell-rail-group">
        <Button
          aria-label={step.label}
          aria-expanded={open}
          aria-controls={open ? `${uid}-branch` : undefined}
          variant="text"
          className="shell-rail-item"
          onHoverStart={() => enter(key, true)}
          onHoverEnd={rest}
          onPress={(event) => {
            rest();
            // Opened by keyboard (or a screen reader): focus moves into the Branch. A pointer leaves focus where it is.
            if (!open)
              intoBranch.current =
                event.pointerType === 'keyboard' || event.pointerType === 'virtual';
            setOpenId(open ? null : key);
          }}
        >
          <span className="shell-rail-icon">
            <Icon name={step.icon} />
            {chargingId === key && (
              <span className="shell-section-line shell-section-charge" aria-hidden="true">
                <span className="shell-section-progress" />
              </span>
            )}
          </span>
          <span aria-hidden="true" className="shell-rail-label">
            {step.label}
          </span>
        </Button>
      </div>
    );
  };
  const shown = steps.find((step) => `step:${step.id}` === openId);
  const shownId = shown?.id;
  // The menu pattern: a Branch opened by keyboard takes focus on the chosen row, or the first.
  useEffect(() => {
    if (!shownId || !intoBranch.current) return;
    intoBranch.current = false;
    const rows = nav.current?.querySelectorAll<HTMLElement>('.shell-branch-choice');
    (
      nav.current?.querySelector<HTMLElement>('.shell-branch-choice[aria-current]') ?? rows?.[0]
    )?.focus();
  }, [shownId]);
  const onBranchKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('.shell-branch-choice')];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const items = [...(nav.current?.querySelectorAll<HTMLElement>('.shell-rail-item') ?? [])];
    const opener = nav.current?.querySelector<HTMLElement>('[aria-expanded="true"]') ?? null;
    let target: HTMLElement | undefined;
    if (event.key === 'ArrowDown') target = rows[Math.min(rows.length - 1, at + 1)];
    else if (event.key === 'ArrowUp') target = rows[Math.max(0, at - 1)];
    else if (event.key === 'Home') target = rows[0];
    else if (event.key === 'End') target = rows.at(-1);
    else if (event.key === 'Tab') {
      // Tab leaves the Branch to the next Rail item; Shift+Tab goes back to the item that opened it.
      const next = opener ? items[items.indexOf(opener) + 1] : undefined;
      target = event.shiftKey ? (opener ?? undefined) : next;
      if (!target) return;
    } else return;
    event.preventDefault();
    target?.focus();
  };
  // The Branch's width is the user's, within 0.75 and 2 times the size's own; a double press on the splitter gives the own width back.
  const [own, setOwn] = useState<number | null>(null);
  const size = branch?.onSize ? (branch.size ?? null) : own;
  const setSize = (next: number | null) => (branch?.onSize ? branch.onSize(next) : setOwn(next));
  const [base, setBase] = useState(0);
  const isShown = Boolean(shown);
  useLayoutEffect(() => {
    if (!isShown || !nav.current) return;
    setBase(parseFloat(getComputedStyle(nav.current).getPropertyValue('--branch-width')) || 0);
  }, [isShown]);
  const min = base * 0.75;
  const max = base * 2;
  return (
    <nav
      ref={nav}
      className="shell-rail"
      data-branch={shown ? '' : undefined}
      style={size === null ? undefined : ({ '--branch-size': `${size}px` } as CSSProperties)}
      aria-label={label}
      onMouseEnter={() => window.clearTimeout(closing.current)}
      onMouseLeave={() => {
        rest();
        // Choices opened from the keyboard stay while focus is in the Rail.
        if (!openId || nav.current?.querySelector(':focus-visible')) return;
        closing.current = window.setTimeout(() => setOpenId(null), time('--dur-leave'));
      }}
    >
      {/* everything above the foot scrolls when it does not fit; the foot keeps its place. */}
      <div
        ref={scroller}
        className="shell-rail-scroll"
        data-above={beyond.above || undefined}
        data-below={beyond.below || undefined}
        onScroll={measure}
      >
        {home && item('home', home, { selected: home.current })}
        {leave && item('leave', { ...leave, icon: LEAVE_ICON[leave.kind] })}
        {steps.map((step, index) => (
          <span key={step.id} className="shell-rail-action shell-rail-step">
            {flow && index > 0 && <FlowLine filled={Boolean(step.done || step.selected)} />}
            {step.choices
              ? group(step)
              : item(`step:${step.id}`, step, { selected: step.selected, lit: step.next })}
          </span>
        ))}
        {actions.map((action) => (
          <span key={action.id} className="shell-rail-action">
            {item(`action:${action.id}`, action)}
          </span>
        ))}
        {search && (
          <span className="shell-rail-action shell-rail-search">
            {item('search', { ...search, icon: 'search' })}
          </span>
        )}
      </div>
      {foot.length > 0 && (
        <div className="shell-rail-foot">
          {withDividers(
            foot.filter((entry) => !entry.global),
            footItem,
          )}
          {foot.some((entry) => entry.global) && (
            <>
              {foot.some((entry) => !entry.global) && (
                <span className="shell-divider" aria-hidden="true" />
              )}
              <div
                ref={globalBox}
                className="shell-rail-global"
                style={over && held.current ? { height: held.current.height } : undefined}
              >
                {over && held.current
                  ? createPortal(
                      <div
                        role="group"
                        aria-label={label}
                        className="shell-lifted"
                        data-over
                        style={
                          {
                            '--lift-left': `${held.current.left}px`,
                            '--lift-top': `${held.current.top}px`,
                            '--lift-width': `${held.current.width}px`,
                          } as CSSProperties
                        }
                      >
                        {withDividers(
                          foot.filter((entry) => entry.global),
                          footItem,
                        )}
                      </div>,
                      over,
                    )
                  : withDividers(
                      foot.filter((entry) => entry.global),
                      footItem,
                    )}
              </div>
            </>
          )}
        </div>
      )}
      {shown && (
        <div
          id={`${uid}-branch`}
          role="group"
          aria-label={shown.label}
          className="shell-branch"
          onKeyDown={onBranchKeyDown}
        >
          <header className="shell-branch-head">
            <SectionHeading level={2}>{shown.label}</SectionHeading>
          </header>
          <div className="shell-branch-list">
            {shown.choices?.map((choice) => (
              <Button
                key={choice.id}
                variant={choice.selected ? 'solid' : 'text'}
                aria-current={choice.selected ? 'true' : undefined}
                className="shell-branch-choice"
                onPress={choice.run}
              >
                {choice.label}
              </Button>
            ))}
          </div>
        </div>
      )}
      {shown && base > 0 && branch && (
        <div className="shell-branch-splitter">
          <Splitter
            label={branch.resizeLabel}
            orientation="vertical"
            value={Math.max(min, Math.min(max, size ?? base))}
            min={min}
            max={max}
            onChange={setSize}
            onReset={() => setSize(null)}
          />
        </div>
      )}
    </nav>
  );
}
