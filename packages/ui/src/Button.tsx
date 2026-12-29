import {
  Button as AriaButton,
  Link as AriaLink,
  type LinkProps as AriaLinkProps,
  Tooltip,
  TooltipTrigger,
  type ButtonProps as AriaButtonProps,
} from 'react-aria-components';
import { tooltipDelay } from './duration';
import { Icon, type IconName } from './Icon';
import { Keys } from './Keys';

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
  /**
   * The keys that do the same (alpha, LUN-11.107): drawn after the name, at the button's end. They are not part of its name; a
   * product that wants them announced passes `aria-keyshortcuts`.
   */
  keys?: readonly string[];
  /**
   * Where it leads: it is then a link, drawn as the button is (LUN-11.15) and read as a link; it navigates and never submits.
   * `target`, `rel` and `download` are the link's own. A link has no `isPending`.
   */
  href?: string;
  target?: string;
  rel?: string;
  download?: boolean | string;
};

/** What only a button has: a link does not take it. */
const BUTTON_ONLY = [
  'isPending',
  'type',
  'form',
  'formAction',
  'formEncType',
  'formMethod',
  'formNoValidate',
  'formTarget',
  'name',
  'value',
];

export function Button({
  variant = 'ghost',
  className = '',
  icon,
  iconEnd,
  truncate = false,
  keys,
  children,
  ...props
}: ButtonProps) {
  // A text of its own gets a place of its own, so that it can wrap or be cut; anything else is drawn as it is given.
  const labelled = typeof children !== 'function' && (icon || iconEnd || keys || isText(children));
  const content = labelled ? (
    <>
      {icon && <Icon name={icon} />}
      <span className="ui-button-label">{children}</span>
      {iconEnd && <Icon name={iconEnd} />}
      {keys && (
        <span className="ui-button-keys" aria-hidden="true">
          <Keys keys={keys} />
        </span>
      )}
    </>
  ) : (
    children
  );
  if (props.href !== undefined) {
    const link = Object.fromEntries(
      Object.entries(props).filter(([name]) => !BUTTON_ONLY.includes(name)),
    ) as AriaLinkProps;
    return (
      <AriaLink
        {...link}
        className={`ui-button ${className}`}
        data-variant={variant}
        data-truncate={truncate || undefined}
      >
        {content as AriaLinkProps['children']}
      </AriaLink>
    );
  }
  return (
    <AriaButton
      {...props}
      className={`ui-button ${className}`}
      data-variant={variant}
      data-truncate={truncate || undefined}
    >
      {content}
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
    <TooltipTrigger delay={tooltipDelay()}>
      <Button {...props} aria-label={label} className={`ui-icon-button ${props.className ?? ''}`}>
        <Icon name={icon} />
      </Button>
      <Tooltip className="ui-tooltip">{label}</Tooltip>
    </TooltipTrigger>
  );
}
