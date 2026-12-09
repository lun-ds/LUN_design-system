import type { ReactNode } from 'react';
import { Icon, type WebIconName } from './Icon';

export type ButtonProps = {
  children: ReactNode;
  variant?: 'primary' | 'solid' | 'danger' | 'ghost' | 'text';
  /** An icon after the text. */
  icon?: WebIconName;
  /** A link that looks like a button: an `<a>` (LUN-18.3). Without it the element is a `<button>`. */
  href?: string;
  type?: 'button' | 'submit' | 'reset';
  onClick?: () => void;
};

/**
 * A button or a link as a button, on the contract `button.*` (LUN-18.2). It is a control high (LUN-17.31) and has no size of its own:
 * the size is that of what it stands in (`data-density`, LUN-18.5). Nothing is disabled (LUN-13).
 */
export function Button({
  children,
  variant = 'primary',
  icon,
  href,
  type = 'button',
  onClick,
}: ButtonProps) {
  const content = (
    <>
      {children}
      {icon ? <Icon name={icon} /> : null}
    </>
  );
  const common = { className: 'lun-button', 'data-variant': variant, onClick };
  return href === undefined ? (
    <button {...common} type={type}>
      {content}
    </button>
  ) : (
    <a {...common} href={href}>
      {content}
    </a>
  );
}
