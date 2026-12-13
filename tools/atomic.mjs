// Generates docs/ATOMIC.md: every part of LUN by the atomic principle of UI design, for people. Levels, themes and words come
// from gallery/src/atomic-levels.ts, which the Lab's showcase reads too. Atoms are the single
// components, molecules and organisms the assemblies built from them, templates the Stage layouts, pages the gallery and the
// Lab. The level of each module is set here; what an assembly is built from and what a page uses is read from the code, so
// the list never says more than the repository holds. A module of the package without a level fails the check.
//   node tools/atomic.mjs [--check]   (root: npm run atomic, npm run atomic:check)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS, LEVEL_TITLES, exportsOf, partsOf } from '../gallery/src/atomic-levels.ts';

export { LEVELS };

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = (file) => readFileSync(join(root, file), 'utf8');

/** The Lab's approved first state (LA1): assemblies products build now, before they enter the package. */
const LAB_ASSEMBLIES = [
  {
    name: 'Review layer: the state and the adapter (the parts are in the package)',
    files: ['gallery/src/lab-review.tsx'],
    brief: 42,
  },
  { name: 'Replace from the Anchor', files: ['gallery/src/lab-replace.tsx'], brief: 42 },
  { name: 'Audit Stage', files: ['gallery/src/lab-audit.tsx'], brief: 42 },
  { name: 'Job queue and Settings', files: ['gallery/src/lab-patterns.tsx'], brief: '43, 44' },
  {
    name: 'Lab shell (Rail, Peek, Inspector, Anchor)',
    files: ['gallery/src/lab-shell.tsx'],
    brief: 46,
  },
];

/** The pages, each with the files that draw it. */
const PAGES = [
  {
    name: 'Gallery: components',
    place: '`gallery/index.html`',
    files: [
      'gallery/src/pages.tsx',
      'gallery/src/data-table-pages.tsx',
      'gallery/src/graph-pages.tsx',
      'gallery/src/player-pages.tsx',
      'gallery/src/widget-pages.tsx',
      'gallery/src/widget-data-pages.tsx',
      'gallery/src/timeline-pages.tsx',
      'gallery/src/shell-pages.tsx',
    ],
  },
  { name: 'Gallery: shell', place: '`gallery/shell.html`', files: ['gallery/src/shell-demo.tsx'] },
  {
    name: 'Gallery: Stage layouts',
    place: '`gallery/stages.html`',
    files: ['gallery/src/stages.tsx'],
  },
  {
    name: 'Gallery: table workspace',
    place: '`gallery/table.html`',
    files: ['gallery/src/table.tsx'],
  },
  { name: 'Gallery: graph', place: '`gallery/graph.html`', files: ['gallery/src/graph.tsx'] },
  {
    name: 'Gallery: video workspace',
    place: '`gallery/video.html`',
    files: ['gallery/src/video.tsx'],
  },
  {
    name: 'Lab: Write and Translate',
    place: '`lab.html?view=write`, `translate`',
    files: [
      'gallery/src/lab-document.tsx',
      'gallery/src/lab-document-tools.tsx',
      'gallery/src/lab-translation-tools.tsx',
      'gallery/src/lab-paper-view.tsx',
      'gallery/src/lab-shell.tsx',
      'gallery/src/lab-review.tsx',
      'gallery/src/lab-replace.tsx',
      'gallery/src/lab-audit.tsx',
    ],
  },
  {
    name: 'Lab: 3D',
    place: '`lab.html?view=spatial`',
    files: [
      'gallery/src/lab-spatial.tsx',
      'gallery/src/lab-shell.tsx',
      'gallery/src/lab-review.tsx',
      'gallery/src/lab-replace.tsx',
    ],
  },
  {
    name: 'Lab: Video',
    place: '`lab.html?view=video`',
    files: [
      'gallery/src/lab-video.tsx',
      'gallery/src/lab-shell.tsx',
      'gallery/src/lab-review.tsx',
      'gallery/src/lab-replace.tsx',
    ],
  },
  {
    name: 'Lab: Jobs and Settings',
    place: '`lab.html?view=jobs`, `settings`',
    files: ['gallery/src/lab-patterns.tsx', 'gallery/src/lab-shell.tsx'],
  },
  {
    name: 'Lab: Ask',
    place: '`lab.html?view=ask`',
    files: ['gallery/src/lab-ask.tsx', 'gallery/src/lab-ask-bar.tsx', 'gallery/src/lab-shell.tsx'],
  },
  {
    name: 'Lab: Point',
    place: '`lab.html?view=point`',
    files: [
      'gallery/src/lab-point.tsx',
      'gallery/src/lab-point-layer.tsx',
      'gallery/src/lab-ask-bar.tsx',
      'gallery/src/lab-shell.tsx',
    ],
  },
];

/** The package's components a file of the gallery uses, from its import of `@lun-ds/ui`. */
function usedBy(files, known) {
  const names = files.flatMap((file) => {
    const match = read(file).match(
      /import \{([^}]*)\} from '(?:@lun-ds\/ui|\.\.\/\.\.\/packages\/ui\/src)'/,
    );
    return match ? match[1].split(',').map((name) => name.replace(/\btype\b/, '').trim()) : [];
  });
  return [...new Set(names.filter((name) => known.has(name)))].sort();
}

export function modules() {
  const base = 'packages/ui/src';
  return ['', 'shell', 'templates'].flatMap((folder) =>
    readdirSync(join(root, base, folder))
      .filter((file) => file.endsWith('.tsx'))
      .map((file) => {
        const id = `${folder ? `${folder}/` : ''}${file.replace(/\.tsx$/, '')}`;
        return { id, source: read(join(base, id + '.tsx')) };
      })
      .filter(({ source }) => exportsOf(source).length > 0),
  );
}

export function build(all = modules()) {
  const levelOf = Object.fromEntries(
    Object.entries(LEVELS).flatMap(([level, ids]) => Object.keys(ids).map((id) => [id, level])),
  );
  const missing = all.filter((module) => !levelOf[module.id]).map((module) => module.id);
  if (missing.length)
    throw new Error(`no level for ${missing.join(', ')} in gallery/src/atomic-levels.ts`);
  const entries = all.map((module) => ({
    ...module,
    level: levelOf[module.id],
    purpose: LEVELS[levelOf[module.id]][module.id].purpose,
    theme: LEVELS[levelOf[module.id]][module.id].theme,
    exports: exportsOf(module.source),
  }));
  const levelOfName = new Map(
    entries.flatMap((entry) => entry.exports.map((name) => [name, entry.level])),
  );
  const known = new Set(levelOfName.keys());
  const byLevel = (names) =>
    ['organism', 'template', 'molecule', 'atom']
      .map((level) => [level, names.filter((name) => levelOfName.get(name) === level)])
      .filter(([, list]) => list.length)
      .map(([level, list]) => `${LEVEL_TITLES[level].title}: ${list.join(', ')}`)
      .join('; ');

  const lines = [
    '<!-- Generated by tools/atomic.mjs from the sources. Do not edit by hand. -->',
    '',
    '# LUN, atom by atom',
    '',
    'Every part of LUN by the atomic principle of UI design: single components (atoms), the assemblies built from them (molecules and organisms), the Stage layouts (templates) and the pages that use them. What an assembly is built from and what a page uses is read from the code. The status of each module (stable, beta) is in [INVENTORY.md](INVENTORY.md).',
    '',
  ];
  for (const level of Object.keys(LEVELS)) {
    const { title, text } = LEVEL_TITLES[level];
    const order = Object.keys(LEVELS[level]);
    const list = entries
      .filter((entry) => entry.level === level)
      .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    lines.push(`## ${title} (${list.length})`, '', text, '');
    lines.push(
      level === 'atom'
        ? '| Theme | Component | What it is |'
        : '| Theme | Assembly | What it is | Built from |',
      level === 'atom' ? '|---|---|---|' : '|---|---|---|---|',
    );
    for (const entry of list) {
      const names = entry.exports.map((name) => `\`${name}\``).join(', ');
      const purpose = entry.purpose;
      const parts = partsOf(entry.source, known).filter((name) => !entry.exports.includes(name));
      lines.push(
        level === 'atom'
          ? `| ${entry.theme} | ${names} | ${purpose} |`
          : `| ${entry.theme} | ${names} | ${purpose} | ${parts.length ? parts.map((p) => `\`${p}\``).join(', ') : '—'} |`,
      );
    }
    lines.push('');
  }
  lines.push(
    '## Lab assemblies (approved first state)',
    '',
    'Built in the Lab and approved as the first state on 2026-11-27 (LA1): products build on them now; they enter the package when a product has used and proved them.',
    '',
    '| Assembly | Brief | Built from |',
    '|---|---|---|',
    ...LAB_ASSEMBLIES.map(
      (entry) => `| ${entry.name} | ${entry.brief} | ${byLevel(usedBy(entry.files, known))} |`,
    ),
    '',
    '## Pages',
    '',
    '| Page | Where | Uses |',
    '|---|---|---|',
    ...PAGES.map(
      (page) => `| ${page.name} | ${page.place} | ${byLevel(usedBy(page.files, known))} |`,
    ),
    '',
  );
  return lines.join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = join(root, 'docs/ATOMIC.md');
  const next = build();
  if (process.argv.includes('--check')) {
    let now = '';
    try {
      now = readFileSync(file, 'utf8');
    } catch {
      // No list yet: it differs from what the sources produce.
    }
    if (now !== next) {
      console.error('docs/ATOMIC.md is not what the sources produce: npm run atomic');
      process.exitCode = 1;
    } else console.log('docs/ATOMIC.md matches the sources: OK');
  } else {
    writeFileSync(file, next);
    console.log('wrote docs/ATOMIC.md');
  }
}
