import {
  Button as AriaButton,
  Tooltip,
  TooltipTrigger,
  type ButtonProps as AriaButtonProps,
} from 'react-aria-components';
import { Icon, type IconName } from './Icon';

export type ButtonProps = Omit<AriaButtonProps, 'className'> & {
  /** How important the action is (`primary`, `solid`, `danger`) or, for a quiet one, where it stands (LUN-11.77). */
  variant?: 'ghost' | 'primary' | 'solid' | 'danger' | 'text' | 'floating';
  className?: string;
  /** An icon before the text. */
  icon?: IconName;
  /** An icon after the text. */
  iconEnd?: IconName;
  /** A text longer than the button's maximum width is cut with an ellipsis instead of wrapping. */
  truncate?: boolean;
};

export function Button({
  variant = 'ghost',
  className = '',
  icon,
  iconEnd,
  truncate = false,
  children,
  ...props
}: ButtonProps) {
  // A text of its own gets a place of its own, so that it can wrap or be cut; anything else is drawn as it is given.
  const labelled = typeof children !== 'function' && (icon || iconEnd || isText(children));
  return (
    <AriaButton
      {...props}
      className={`ui-button ${className}`}
      data-variant={variant}
      data-truncate={truncate || undefined}
    >
      {labelled ? (
        <>
          {icon && <Icon name={icon} />}
          <span className="ui-button-label">{children}</span>
          {iconEnd && <Icon name={iconEnd} />}
        </>
      ) : (
        children
      )}
    </AriaButton>
  );
}

/** A string or a number, also in pieces, as `Export {count} rows` is given. */
const isText = (children: unknown) =>
  [children].flat().every((piece) => typeof piece === 'string' || typeof piece === 'number');

export function IconButton({
  label,
  icon,
  ...props
}: Omit<ButtonProps, 'children' | 'aria-label' | 'icon' | 'iconEnd' | 'truncate'> & {
  label: string;
  icon: IconName;
}) {
  return (
    <TooltipTrigger>
      <Button {...props} aria-label={label} className={`ui-icon-button ${props.className ?? ''}`}>
        <Icon name={icon} />
      </Button>
      <Tooltip className="ui-tooltip">{label}</Tooltip>
    </TooltipTrigger>
  );
}
