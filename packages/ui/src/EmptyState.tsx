import type { ReactNode } from 'react';
import { Heading } from 'react-aria-components';
import { Button } from './Button';

/** Nothing here yet: what is missing and the one next step. */
export function EmptyState({
  title,
  level = 2,
  children,
  actionLabel,
  onAction,
}: {
  title: string;
  level?: 1 | 2;
  children?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="ui-empty">
      <Heading level={level} className="ui-empty-title">
        {title}
      </Heading>
      {children && <p className="ui-empty-text">{children}</p>}
      {actionLabel && onAction && (
        <Button variant="primary" onPress={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
