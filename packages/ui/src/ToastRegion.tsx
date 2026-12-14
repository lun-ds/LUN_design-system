import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Toast } from './Toast';
import type { IconName } from './Icon';

/**
 * What a notice says. `success` is momentary (4 s, LUN-11.57), `undo` stays 6 s (LUN-12.14) and `info` stays until it is dismissed or
 * handled. Warnings and errors are Alerts in place and are NOT notices (LUN-11.57). At most one action (LUN-11.93).
 */
export type Notice = {
  text: string;
  kind?: 'success' | 'undo' | 'info';
  actionLabel?: string;
  actionIcon?: IconName;
  onAction?: () => void;
};
type Queued = Notice & { id: number };

/** The time a kind of notice stays, in ms; none for what stays until it is dismissed. */
const STAYS = { success: 4000, undo: 6000, info: null } as const;

/** The queue the product adds notices to: `add` shows one and answers its id, `close` takes one away. */
export type Notices = {
  add: (notice: Notice) => number;
  close: (id: number) => void;
  subscribe: (listen: () => void) => () => void;
  all: () => readonly Queued[];
};

export function createNotices(): Notices {
  let list: readonly Queued[] = [];
  let next = 1;
  const listeners = new Set<() => void>();
  const set = (to: readonly Queued[]) => {
    list = to;
    listeners.forEach((listen) => listen());
  };
  return {
    add: (notice) => {
      const id = next++;
      set([...list, { ...notice, id }]);
      return id;
    },
    close: (id) => set(list.filter((entry) => entry.id !== id)),
    subscribe: (listen) => {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },
    all: () => list,
  };
}

/**
 * The place of the notices in the shell (alpha, LUN-11.110): over the Workspace at its lower left edge beside the Rail, the oldest
 * above, the newest below. Put it among the `children` of a `ShellFrame`. A notice is announced politely, stays while the pointer or
 * the focus is on the region, and an action is a stop of Tab. `label` names the region and `dismissLabel` the cross of a notice that
 * stays.
 * @alpha
 */
export function ToastRegion({
  notices,
  label,
  dismissLabel,
}: {
  notices: Notices;
  label: string;
  dismissLabel: string;
}) {
  const items = useSyncExternalStore(notices.subscribe, notices.all, notices.all);
  const [held, setHeld] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  // Each notice runs its own clock; while the region is held no clock runs, and a clock starts over when it is let go
  // (shortcut: a notice that was held shows its whole time again).
  useEffect(() => {
    if (held) return;
    const clocks = items.flatMap((item) => {
      const time = STAYS[item.kind ?? 'success'];
      return time === null ? [] : [window.setTimeout(() => notices.close(item.id), time)];
    });
    return () => clocks.forEach((clock) => window.clearTimeout(clock));
  }, [items, held, notices]);
  return (
    <div
      ref={region}
      className="ui-toast-region"
      role="region"
      aria-label={label}
      aria-live="polite"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(region.current?.contains(document.activeElement) ?? false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
    >
      {items.map((item) => (
        <Toast
          key={item.id}
          announce={false}
          actionLabel={item.actionLabel}
          actionIcon={item.actionIcon}
          onAction={
            item.onAction &&
            (() => {
              item.onAction?.();
              notices.close(item.id);
            })
          }
          dismissLabel={STAYS[item.kind ?? 'success'] === null ? dismissLabel : undefined}
          onDismiss={() => notices.close(item.id)}
        >
          {item.text}
        </Toast>
      ))}
    </div>
  );
}
