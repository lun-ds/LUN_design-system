import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { initHeader } from './header';

export type HeaderLink = { label: string; href?: string; current?: boolean };

/**
 * The website header on the contract `header` (LUN-18.2): the brand on the left, the navigation on the right. Where the
 * links do not fit, the same `<nav>` is a popover layer that a button opens and closes without any script (LUN-18.3).
 * `tone="light"` is for a header over a dark hero. `scroll` names what it does while the page scrolls (LUN-18.8): `hide` (the
 * default: it leaves going down and returns going up), `condense`, `float` or `static` (it goes with the page); each only adds to the working header and needs the
 * module `web.js` or this component's own `initHeader`.
 */
export function SiteHeader({
  brand = 'LUN',
  brandHref = '/',
  links = [],
  tone = 'dark',
  actionLabel,
  actionHref = '#',
  menuId = 'lun-menu',
  scroll = 'hide',
  enhance = true,
}: {
  brand?: string;
  brandHref?: string;
  links?: readonly HeaderLink[];
  tone?: 'dark' | 'light';
  actionLabel?: string;
  actionHref?: string;
  /** The id of the menu layer; unique on the page. */
  menuId?: string;
  scroll?: 'hide' | 'condense' | 'float' | 'static';
  /** Run the scroll behaviour (default). The contract page switches it off to show the markup as a page without a script has it. */
  enhance?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(
    () => (enhance && root.current ? initHeader(root.current) : undefined),
    [enhance, scroll],
  );
  return (
    <header className="lun-header" data-tone={tone} data-scroll={scroll} ref={root}>
      <a className="lun-header-brand" href={brandHref}>
        {brand}
      </a>
      <button
        className="lun-header-toggle"
        type="button"
        popoverTarget={menuId}
        aria-label="open menu"
      >
        <Icon name="menu-2" />
      </button>
      <nav className="lun-header-nav" id={menuId} popover="auto" aria-label="main">
        <button
          className="lun-header-close"
          type="button"
          popoverTarget={menuId}
          popoverTargetAction="hide"
          aria-label="close menu"
        >
          <Icon name="x" />
        </button>
        {links.map((link) => (
          <a
            key={link.label}
            className="lun-header-link"
            href={link.href ?? '#'}
            aria-current={link.current ? 'page' : undefined}
          >
            {link.label}
          </a>
        ))}
        {actionLabel ? (
          <a className="lun-header-action" href={actionHref}>
            {actionLabel}
          </a>
        ) : null}
      </nav>
    </header>
  );
}
