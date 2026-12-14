import { Dialog as AriaDialog } from 'react-aria-components';
import { Checkbox } from '../Checkbox';
import { Button, IconButton } from '../Button';
import { Icon, type IconName } from '../Icon';
import { DialogTrigger, Popover } from '../overlays';
import { useScrollEdges } from './scroll-edges';
import { withDividers } from './dividers';

export type PeekSection = { id: string; label: string; icon: IconName };
/** One independent yes or no of a Peek action's list: a checkbox row. */
export type PeekChoice = {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};
/** A neutral action. With `choices` its icon opens them as checkbox rows in a popover instead of running; it is never the commit. */
export type PeekAction = {
  id: string;
  label: string;
  icon: IconName;
  run: () => void;
  pending?: boolean;
  choices?: readonly PeekChoice[];
  /** Neighbouring actions of different groups are kept apart by a small divider (LUN-12.40). */
  group?: string;
};
/** The commit and the remove have no id: each has one slot. */
export type PeekSlot = Omit<PeekAction, 'id' | 'choices' | 'group'>;
/** Peek order (LUN-12.15): section icons, neutral actions, the one Volcano commit, then `remove` alone at the bottom. */
export type PeekSlots = {
  actions: readonly PeekAction[];
  commit: PeekSlot | null;
  remove: PeekSlot | null;
};
export const NO_PEEK: PeekSlots = { actions: [], commit: null, remove: null };

function PeekChoices({ action }: { action: PeekAction }) {
  return (
    <DialogTrigger>
      <IconButton icon={action.icon} label={action.label} variant="text" />
      <Popover placement="left top">
        <AriaDialog aria-label={action.label} className="shell-peek-choices">
          <div className="ui-rows">
            {action.choices?.map((choice) => (
              <Checkbox
                key={choice.id}
                label={choice.label}
                checked={choice.checked}
                onChange={choice.onChange}
              />
            ))}
          </div>
        </AriaDialog>
      </Popover>
    </DialogTrigger>
  );
}

/** The commit or the trash in its slot: an icon, or, while the Inspector is open, a bar with its name across it (LUN-12.15). Both are built alike. */
function PeekSlotButton({
  slot,
  named,
  variant,
}: {
  slot: PeekSlot;
  named: boolean;
  variant: 'primary' | 'text';
}) {
  return named ? (
    <Button
      variant={variant === 'text' ? 'ghost' : variant}
      className="shell-peek-bar"
      isPending={slot.pending}
      onPress={slot.run}
    >
      <span>{slot.label}</span>
      <Icon name={slot.icon} />
    </Button>
  ) : (
    <IconButton
      icon={slot.icon}
      label={slot.label}
      variant={variant}
      isPending={slot.pending}
      onPress={slot.run}
    />
  );
}

/**
 * The Peek: section icons, neutral actions, then two slots at the bottom that keep their place: the one Volcano commit and, below it,
 * `remove` alone (LUN-12.6, LUN-12.14, LUN-12.15). It is as wide as the Rail. Only a section has something to show (LUN-17.7): a
 * Stage's Peek has no sections. A section icon shows its section after a dwell (LUN-12.24): `chargingId` is the icon whose dwell runs.
 */
export function PeekFrame({
  sections = [],
  selectedId,
  open = false,
  progress = {},
  navLabel,
  toolbarLabel,
  slots = NO_PEEK,
  chargingId = null,
  onEnter,
  onLeave,
  onSelect,
}: {
  sections?: readonly PeekSection[];
  selectedId?: string;
  /** The Inspector is open: the selected section shows its scroll line, and the commit and the trash are bars with their names. */
  open?: boolean;
  /** Scroll position per section, 0 to 1. */
  progress?: Readonly<Record<string, number>>;
  navLabel: string;
  toolbarLabel: string;
  slots?: PeekSlots;
  /** The section icon whose dwell runs: a line on it fills once (LUN-9.8). */
  chargingId?: string | null;
  /** The pointer came onto a section icon. */
  onEnter?: (id: string) => void;
  /** The pointer left a section icon. */
  onLeave?: () => void;
  onSelect?: (id: string, focus: boolean) => void;
}) {
  // The icons and actions scroll when the window is too low for them; the commit and the trash keep their place.
  const { scroller, beyond, measure } = useScrollEdges();
  return (
    <div className="shell-peek">
      <div
        ref={scroller}
        className="shell-peek-scroll"
        data-above={beyond.above || undefined}
        data-below={beyond.below || undefined}
        onScroll={measure}
      >
        {sections.length > 0 && (
          <nav className="shell-peek-group" aria-label={navLabel}>
            {sections.map((section) => (
              <span
                className="shell-section-icon"
                key={section.id}
                onMouseEnter={() => onEnter?.(section.id)}
                onMouseLeave={onLeave}
              >
                <IconButton
                  icon={section.icon}
                  label={section.label}
                  variant={open && section.id === selectedId ? 'solid' : 'text'}
                  onFocus={() => onSelect?.(section.id, false)}
                  onPress={() => onSelect?.(section.id, true)}
                />
                {open && section.id === selectedId && (
                  <span className="shell-section-line" aria-hidden="true">
                    <span
                      className="shell-section-progress"
                      style={{ transform: `scaleY(${progress[section.id] ?? 1})` }}
                    />
                  </span>
                )}
                {chargingId === section.id && (
                  <span className="shell-section-line shell-section-charge" aria-hidden="true">
                    <span className="shell-section-progress" />
                  </span>
                )}
              </span>
            ))}
          </nav>
        )}
        {slots.actions.length > 0 && (
          <div className="shell-peek-group" role="toolbar" aria-label={toolbarLabel}>
            {withDividers(slots.actions, (action) =>
              action.choices ? (
                <PeekChoices key={action.id} action={action} />
              ) : (
                <IconButton
                  key={action.id}
                  icon={action.icon}
                  label={action.label}
                  variant="text"
                  isPending={action.pending}
                  onPress={action.run}
                />
              ),
            )}
          </div>
        )}
      </div>
      {/* Two slots that keep their place: the commit never moves when the trash comes or goes (LUN-12.15). */}
      <div className="shell-peek-foot">
        <div className="shell-peek-slot">
          {slots.commit && <PeekSlotButton slot={slots.commit} named={open} variant="primary" />}
        </div>
        <div className="shell-peek-slot">
          {slots.remove && <PeekSlotButton slot={slots.remove} named={open} variant="text" />}
        </div>
      </div>
    </div>
  );
}
