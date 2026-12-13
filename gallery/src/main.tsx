import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PAGES, statesOf, type PageDef } from './pages';
import { MANIFEST, SIZES, viewsOf, type Size } from './manifest';
import statusFile from '../status.json';
import './gallery.css';
import './theme';
import { SCENES } from './identity-scenes';

const params = new URLSearchParams(location.search);
const size = (SIZES as readonly string[]).includes(params.get('size') ?? '')
  ? (params.get('size') as Size)
  : 's';
// The package sets the step on <html> (density.ts); the gallery fixes it so every size is a page.
document.documentElement.dataset.density = size;

/** What each page belongs to; a page not named here is a control. */
const GROUPS: { title: string; ids: readonly string[] }[] = [
  {
    title: 'Shell',
    ids: [
      'shell-frame',
      'rail-frame',
      'peek-frame',
      'inspector-frame',
      'anchor-bar',
      'dialog-host',
    ],
  },
  {
    title: 'Stage templates',
    ids: [
      'stage-frame',
      'stage-single',
      'stage-sections',
      'stage-detail',
      'stage-split',
      'stage-preview',
      'stage-tiles',
      'stage-table',
      'stage-steps',
      'stage-overview',
      'stage-board',
      'stage-focus',
      'stage-canvas',
    ],
  },
  {
    title: 'Workspaces',
    ids: [
      'workspace-path',
      'workspace-split',
      'splitter',
      'data-table',
      'player',
      'timeline',
      'graph-canvas',
      'graph-list',
      'widget-grid',
    ],
  },
  { title: 'Feedback', ids: ['alert', 'toast', 'empty-state', 'feedback', 'overlays', 'pending'] },
];
/** Pages that are not in the manifest: whole windows and the alpha package. */
const LINKS: Record<string, { href: string; title: string; note: string }[]> = {
  Shell: [
    { href: '/shell.html', title: 'The whole shell', note: 'scenarios in a window of their own' },
  ],
  'Stage templates': [
    { href: '/stages.html', title: 'Catalogue of the twelve', note: 'every layout in a Stage' },
  ],
  Workspaces: [
    { href: '/lab.html', title: 'Lab', note: 'interactive prototypes of the workspaces' },
    { href: '/graph.html', title: 'Graph Workspace', note: 'three scenes, curved wires' },
    { href: '/video.html', title: 'Video Workspace', note: 'Player and Timeline' },
    { href: '/table.html', title: 'Table Workspace', note: 'text side by side and records' },
  ],
  'Other media': [
    { href: '/web.html', title: 'web', note: 'alpha: @lun-ds/web, its fixtures and their parity' },
  ],
};
const status = (id: string) => {
  if (MANIFEST.find((page) => page.id === id)?.alpha) return 'alpha';
  const checks = (statusFile.pages as Record<string, Record<string, string> | undefined>)[id];
  return ['axe', 'screenshot', 'keyboard'].every((check) => checks?.[check] === 'pass')
    ? 'stable'
    : 'beta';
};

function Overview() {
  const named = GROUPS.flatMap((group) => group.ids);
  const groups = [
    ...GROUPS.slice(0, 3),
    { title: 'Controls', ids: PAGES.map((page) => page.id).filter((id) => !named.includes(id)) },
    GROUPS[3]!,
    { title: 'Other media', ids: [] },
  ];
  const byId = new Map(PAGES.map((page) => [page.id, page]));
  return (
    <main className="gallery gallery-overview">
      <h1>LUN gallery</h1>
      <p className="gallery-note">
        What @lun-ds/ui holds today, light, at sizes XS, S, M and L. Each page names its status:
        stable when the gate proves it, otherwise beta; alpha for a part built in the Lab for a
        product to try.
      </p>
      {groups.map((group) => (
        <section key={group.title} aria-labelledby={`group-${group.title}`}>
          <h2 id={`group-${group.title}`}>{group.title}</h2>
          <ul className="gallery-index">
            {(LINKS[group.title] ?? []).map((link) => (
              <li key={link.href}>
                <span className="gallery-title">
                  <a href={link.href}>{link.title}</a>
                </span>
                <span className="gallery-status">{link.note}</span>
              </li>
            ))}
            {group.ids
              .map((id) => byId.get(id))
              .filter((page): page is PageDef => Boolean(page))
              .map((page) => (
                <li key={page.id}>
                  <strong>{page.title}</strong>
                  <span className="gallery-status" data-status={status(page.id)}>
                    {status(page.id)}
                  </span>
                  {SIZES.map((s) => (
                    <a key={s} href={`/?page=${page.id}&size=${s}`}>
                      {s.toUpperCase()}
                    </a>
                  ))}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

/**
 * One or several specimens alone, without a heading or a caption: what the identity decks photograph (tools/identity-shots.mjs).
 * `scene` names the specimens of a page by their labels, joined by `|`, or a composition of identity-scenes.tsx.
 */
function Scene({ page, names }: { page?: PageDef; names: string }) {
  const custom = SCENES[names];
  if (custom)
    return (
      <main className="gallery gallery-scene">
        <figure className="gallery-specimen">{custom()}</figure>
      </main>
    );
  if (!page) return null;
  const wanted = names.split('|');
  const state = params.get('state') ?? undefined;
  return (
    <main className="gallery gallery-scene">
      {wanted.map((label) => {
        const specimen = page.specimens.find((s) => s.label === label || s.label.startsWith(label));
        const cell = specimen && (state ? specimen.cells[state] : Object.values(specimen.cells)[0]);
        return cell ? (
          <figure
            key={label}
            className="gallery-specimen"
            data-wide={specimen.wide || undefined}
            data-tall={specimen.tall || undefined}
          >
            {cell()}
          </figure>
        ) : null;
      })}
    </main>
  );
}

function View({ page, view }: { page: PageDef; view: string }) {
  const overlay = page.overlay ?? [];
  const states = view === 'all' ? statesOf(page).filter((s) => !overlay.includes(s)) : [view];
  return (
    <main className="gallery">
      <h1>
        {page.title} <span className="gallery-size">{size.toUpperCase()}</span>
      </h1>
      <nav className="gallery-views" aria-label="Views">
        {viewsOf(page).map((v) => (
          <a
            key={v}
            href={`/?page=${page.id}&size=${size}&view=${v}`}
            aria-current={v === view ? 'page' : undefined}
          >
            {v}
          </a>
        ))}
      </nav>
      {states.map((state) => {
        // A `once` specimen (the primary action) shows in its first state of the overview only.
        const shown = page.specimens.filter(
          (s) =>
            s.cells[state] &&
            !(view === 'all' && s.once && states.find((x) => s.cells[x]) !== state),
        );
        if (shown.length === 0) return null;
        return (
          <section key={state} className="gallery-state" aria-labelledby={`state-${state}`}>
            <h2 id={`state-${state}`}>{state}</h2>
            <div className="gallery-row">
              {shown.map((specimen) => (
                <figure
                  key={specimen.label}
                  className="gallery-specimen"
                  data-wide={specimen.wide || undefined}
                  data-tall={specimen.tall || undefined}
                >
                  <figcaption>{specimen.label}</figcaption>
                  {specimen.cells[state]()}
                </figure>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}

const page = PAGES.find((p) => p.id === params.get('page'));
const view = params.get('view') ?? 'all';
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {params.get('scene') ? (
      <Scene page={page} names={params.get('scene')!} />
    ) : page && viewsOf(page).includes(view) ? (
      <View page={page} view={view} />
    ) : (
      <Overview />
    )}
  </StrictMode>,
);
