import type { ReactNode } from 'react';
import { Button, IconButton } from './Button';
import { Icon } from './Icon';

export type AlertProps = {
  variant?: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  children?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  dismissLabel?: string;
  onDismiss?: () => void;
};

/**
 * A message that stays until it is dealt with; the title says what happened. For a state (success, warning, danger) the whole surface
 * takes the signal colour; `info` stands on the block surface (LUN-11.24).
 */
export function Alert({
  variant = 'info',
  title,
  children,
  actionLabel,
  onAction,
  dismissLabel,
  onDismiss,
}: AlertProps) {
  const urgent = variant === 'danger' || variant === 'warning';
  return (
    <div
      className="ui-alert"
      data-variant={variant}
      role={urgent ? 'alert' : 'status'}
      aria-atomic="true"
    >
      <div className="ui-alert-body">
        <div className="ui-alert-title">{title}</div>
        {children && <div className="ui-alert-text">{children}</div>}
        {actionLabel && onAction && (
          <Button variant="text" className="ui-alert-action" onPress={onAction}>
            {actionLabel}
            <Icon name="arrow-right" />
          </Button>
        )}
      </div>
      {dismissLabel && onDismiss && (
        <IconButton icon="x" label={dismissLabel} variant="text" onPress={onDismiss} />
      )}
    </div>
  );
}
