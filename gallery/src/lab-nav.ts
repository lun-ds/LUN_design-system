import type { Level } from './atomic-levels';

/**
 * The Lab's map: two modes, a few groups each, the pages inside a group. A page keeps the address it always had (`view`,
 * `show`, `ref`; the web's own is `web`), so a link to a page of the Lab does not break when the groups change.
 */
export type ShowId =
  | Level
  | 'system'
  | 'hierarchy'
  | 'buttons'
  | 'choices'
  | 'segments'
  | 'fields'
  | 'additions'
  | 'search'
  | 'tabs'
  | 'signs'
  | 'colors'
  | 'slider'
  | 'datatable'
  | 'anchor'
  | 'overlays'
  | 'steps'
  | 'frame'
  | 'stagepx'
  | 'widgets'
  | 'timelinepx'
  | 'playerpx';
export type ViewId =
  'write' | 'translate' | 'spatial' | 'video' | 'jobs' | 'settings' | 'ask' | 'comments' | 'point';
export type WebId = 'components' | 'headers' | 'site' | 'contract';

export type LabPage =
  | { kind: 'view'; id: ViewId; label: string; page?: string }
  | { kind: 'show'; id: ShowId; label: string }
  | { kind: 'ref'; id: string; label: string; page: string }
  | { kind: 'web'; id: WebId; label: string };
export type LabGroup = {
  id: string;
  label: string;
  /** The accessible name of the group's page list. */
  navLabel: string;
  pages: readonly LabPage[];
};

const show = (id: ShowId, label: string): LabPage => ({ kind: 'show', id, label });

/** Desktop: the package as it is built, the Lab's prototypes, and what the package already holds. */
export const DESKTOP: readonly LabGroup[] = [
  {
    id: 'system',
    label: 'System',
    navLabel: 'Showcase',
    pages: [
      show('system', 'System'),
      show('hierarchy', 'Hierarchy'),
      show('atom', 'Atoms'),
      show('molecule', 'Molecules'),
      show('organism', 'Organisms'),
      show('template', 'Templates'),
    ],
  },
  {
    id: 'controls',
    label: 'Controls',
    navLabel: 'Showcase',
    pages: [
      show('buttons', 'Buttons'),
      show('choices', 'Choices'),
      show('segments', 'Segmented'),
      show('fields', 'Fields'),
      show('additions', 'Additions'),
      show('search', 'Search'),
      show('tabs', 'Tabs'),
      show('signs', 'Signs'),
      show('colors', 'ColorField'),
      show('slider', 'Slider'),
    ],
  },
  {
    id: 'layout',
    label: 'Layout',
    navLabel: 'Showcase',
    pages: [
      show('frame', 'Shell'),
      show('stagepx', 'Stages'),
      show('anchor', 'Anchor'),
      show('overlays', 'Overlays'),
      show('steps', 'Steps'),
    ],
  },
  {
    id: 'data',
    label: 'Data and media',
    navLabel: 'Showcase',
    pages: [
      show('datatable', 'DataTable'),
      show('widgets', 'Widgets'),
      show('timelinepx', 'Timeline'),
      show('playerpx', 'Player'),
    ],
  },
  {
    id: 'prototypes',
    label: 'Prototypes',
    navLabel: 'Lab prototypes',
    pages: [
      { kind: 'view', id: 'write', label: 'Write' },
      { kind: 'view', id: 'translate', label: 'Translate' },
      { kind: 'view', id: 'spatial', label: '3D' },
      { kind: 'view', id: 'video', label: 'Video' },
      { kind: 'view', id: 'jobs', label: 'Jobs' },
      { kind: 'view', id: 'settings', label: 'Settings' },
      { kind: 'view', id: 'ask', label: 'Ask' },
      { kind: 'view', id: 'comments', label: 'Comments' },
      { kind: 'view', id: 'point', label: 'Point' },
    ],
  },
  {
    id: 'approved',
    label: 'Approved',
    navLabel: 'Approved in the package',
    pages: [
      { kind: 'ref', id: 'components', label: 'Components', page: '/index.html' },
      { kind: 'ref', id: 'shell', label: 'Shell', page: '/shell.html' },
      { kind: 'ref', id: 'stages', label: 'Stages', page: '/stages.html' },
      { kind: 'ref', id: 'table', label: 'Table', page: '/table.html' },
      { kind: 'ref', id: 'graph', label: 'Graph', page: '/graph.html' },
      { kind: 'ref', id: 'player', label: 'Player', page: '/video.html' },
    ],
  },
];

/** Web: `@lun-ds/web` in its own page, apart from the desktop's tokens. The sites' widths stand in for the size setting. */
export const WEB: readonly LabGroup[] = [
  {
    id: 'web-components',
    label: 'Components',
    navLabel: 'Web components',
    pages: [
      { kind: 'web', id: 'components', label: 'Specimens' },
      { kind: 'web', id: 'headers', label: 'Header scroll' },
    ],
  },
  {
    id: 'web-site',
    label: 'Site',
    navLabel: 'Web site',
    pages: [{ kind: 'web', id: 'site', label: 'Sample site' }],
  },
  {
    id: 'web-contract',
    label: 'Contract',
    navLabel: 'Web contract',
    pages: [{ kind: 'web', id: 'contract', label: 'Fixtures and parity' }],
  },
];

export const WIDTHS = [
  { id: 'phone', label: 'Phone, 360 px', px: 360 },
  { id: 'tablet', label: 'Tablet, 768 px', px: 768 },
  { id: 'desktop', label: 'Desktop, 1280 px', px: 1280 },
  { id: 'full', label: 'Full width', px: 0 },
] as const;

const same = (page: LabPage, kind: string, id: string | null) =>
  page.kind === kind && page.id === id;

/** The page an address names, in either mode; the Write prototype when it names none. */
export function currentPage(params: URLSearchParams): LabPage {
  const all = [...DESKTOP, ...WEB].flatMap((group) => group.pages);
  const named =
    all.find((page) => same(page, 'show', params.get('show'))) ??
    all.find((page) => same(page, 'ref', params.get('ref'))) ??
    all.find((page) => same(page, 'web', params.get('web'))) ??
    all.find((page) => same(page, 'view', params.get('view')));
  return named ?? DESKTOP[4].pages[0];
}

export const modeOf = (page: LabPage) => (page.kind === 'web' ? 'web' : 'desktop');
export const groupOf = (page: LabPage) =>
  [...DESKTOP, ...WEB].find(
    (group) =>
      group.pages.includes(page) ||
      group.pages.some((p) => p.kind === page.kind && p.id === page.id),
  )!;

export function hrefOf(page: LabPage, search: { size: string; width: string }) {
  const tail = page.kind === 'web' ? `width=${search.width}` : `size=${search.size}`;
  return `/lab.html?${page.kind}=${page.id}&${tail}`;
}
