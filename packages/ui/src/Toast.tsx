import type { ReactNode } from 'react';
import { Button, IconButton } from './Button';
import type { IconName } from './Icon';

/**
 * A momentary message with at most one action. An action an icon says is that icon, named by its tooltip; a word stands only where no
 * icon says it (LUN-11.93). The host decides how long the message stays.
 */
export function Toast({
  children,
  actionLabel,
  actionIcon,
  onAction,
  dismissLabel,
  onDismiss,
}: {
  children: ReactNode;
  /** The action's words: shown, or with `actionIcon` its accessible name and tooltip. */
  actionLabel?: string;
  actionIcon?: IconName;
  onAction?: () => void;
  dismissLabel?: string;
  onDismiss?: () => void;
}) {
  return (
    <div className="ui-toast" role="status" aria-atomic="true">
      <span className="ui-toast-text">{children}</span>
      {actionLabel &&
        onAction &&
        (actionIcon ? (
          <IconButton icon={actionIcon} label={actionLabel} variant="text" onPress={onAction} />
        ) : (
          <Button variant="text" onPress={onAction}>
            {actionLabel}
          </Button>
        ))}
      {dismissLabel && onDismiss && (
        <IconButton icon="x" label={dismissLabel} variant="text" onPress={onDismiss} />
      )}
    </div>
  );
}
