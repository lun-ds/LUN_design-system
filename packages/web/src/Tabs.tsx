import { useEffect, useRef, type ReactNode } from 'react';
import { initTabs } from './tabs-pattern';

/**
 * Views of one thing on the contract `tabs` (LUN-18.2, LUN-18.10): a row of links, each to a panel below. Without a script the first
 * panel shows and a tab shows its panel by `:target`; the small module `web.js` adds the tab pattern (roles, arrow keys, one
 * panel at a time), which `initTabs` also gives to this component (LUN-18.3). Panel ids are `id-1`, `id-2` and so on.
 */
export function Tabs({
  id = 'tabs',
  label,
  tabs,
  enhance = true,
}: {
  id?: string;
  /** The name of the row, for assistive technology. */
  label: string;
  tabs: readonly { label: string; children: ReactNode }[];
  /** Run the tab pattern (default). The contract page switches it off to show the markup as a page without a script has it. */
  enhance?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => (enhance && root.current ? initTabs(root.current) : undefined), [enhance]);
  return (
    <div className="lun-tabs" id={id} data-lun-tabs="" ref={root}>
      <nav className="lun-tabs-list" aria-label={label}>
        {tabs.map((tab, index) => (
          <a
            key={tab.label}
            className="lun-tab"
            href={`#${id}-${index + 1}`}
            aria-current={index === 0 ? 'true' : undefined}
          >
            {tab.label}
          </a>
        ))}
      </nav>
      {tabs.map((tab, index) => (
        <div key={tab.label} className="lun-tab-panel" id={`${id}-${index + 1}`}>
          {tab.children}
        </div>
      ))}
    </div>
  );
}
