/**
 * The tab pattern (LUN-18.3), added to markup that already works: without it the first panel shows and a tab link shows its panel by
 * `:target`. With it the row is a tablist, a tab selects its panel (the others are `hidden`), the arrow keys, Home and End move
 * along the row and select as they go, and only the selected tab is in the tab order. A panel whose id is in the address shows
 * first. Returns the function that takes it away again.
 */
export function initTabs(root: HTMLElement): () => void {
  const list = root.querySelector<HTMLElement>('.lun-tabs-list');
  const tabs = [...root.querySelectorAll<HTMLAnchorElement>('.lun-tab')];
  const panels = tabs.map((tab) =>
    root.querySelector<HTMLElement>(`#${CSS.escape(tab.hash.slice(1))}`),
  );
  if (!list || tabs.length < 2 || panels.some((panel) => !panel)) return () => undefined;

  const select = (index: number, focus = false) => {
    tabs.forEach((tab, at) => {
      tab.setAttribute('aria-selected', String(at === index));
      tab.tabIndex = at === index ? 0 : -1;
      panels[at]!.hidden = at !== index;
    });
    if (focus) tabs[index].focus();
  };
  const click = (event: MouseEvent) => {
    event.preventDefault();
    select(tabs.indexOf(event.currentTarget as HTMLAnchorElement));
  };
  const key = (event: KeyboardEvent) => {
    const from = tabs.indexOf(event.currentTarget as HTMLAnchorElement);
    const to = { ArrowRight: from + 1, ArrowLeft: from - 1, Home: 0, End: tabs.length - 1 }[
      event.key
    ];
    if (to === undefined) return;
    event.preventDefault();
    select((to + tabs.length) % tabs.length, true);
  };

  list.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    tab.id ||= `${panels[index]!.id}-tab`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index]!.id);
    tab.removeAttribute('aria-current');
    panels[index]!.setAttribute('role', 'tabpanel');
    panels[index]!.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', click);
    tab.addEventListener('keydown', key);
  });
  root.dataset.ready = '';
  const named = panels.findIndex((panel) => panel!.id === location.hash.slice(1));
  select(Math.max(named, 0));

  return () => {
    tabs.forEach((tab) => {
      tab.removeEventListener('click', click);
      tab.removeEventListener('keydown', key);
    });
  };
}
