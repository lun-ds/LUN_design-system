// Checks the rule chapters in ai/:
//   1. ids: every rule id `**LUN-<chapter>.<n>**` is defined once, in its own chapter; every LUN-x.y cited in the
//      repository's Markdown exists; every line of a chapter with MUST or NEVER carries an id.
//   2. decisions: every decision cited in a chapter as "(W5)" or "(K1, K4)" is a row of docs/decisions/LIST.md.
//   3. contradictions: a short list of statements that must hold together across chapters, summary and tokens.
// node tools/check-rules.mjs   (root: npm run check:rules; part of npm test)
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect } from '../packages/tokens/scripts/generate.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const errors = [];
const fail = (message) => errors.push(message);

// ---- 1. ids ------------------------------------------------------------------------------------

const chapters = readdirSync(join(root, 'ai'))
  .filter((f) => /^\d{2}-.*\.md$/.test(f))
  .sort();
const text = Object.fromEntries(chapters.map((f) => [f, read(`ai/${f}`)]));
const DEFINE = /\*\*(LUN-(\d+)\.(\d+))\*\*/g;
const CITE = /LUN-\d+\.\d+/g;
const defined = new Map();
for (const file of chapters) {
  const number = Number(file.slice(0, 2));
  let insideTokens = false;
  text[file].split('\n').forEach((line, i) => {
    const where = `ai/${file}:${i + 1}`;
    if (line.includes('<!-- tokens:begin')) insideTokens = true;
    if (line.includes('<!-- tokens:end')) {
      insideTokens = false;
      return;
    }
    for (const [, id, chapter] of line.matchAll(DEFINE)) {
      if (defined.has(id)) fail(`${where}: ${id} is defined twice (first at ${defined.get(id)})`);
      else defined.set(id, where);
      if (Number(chapter) !== number) fail(`${where}: ${id} is defined outside chapter ${chapter}`);
    }
    if (!insideTokens && /\b(MUST|NEVER)\b/.test(line) && !DEFINE.test(line))
      fail(`${where}: a MUST or NEVER line without a rule id`);
    DEFINE.lastIndex = 0;
  });
}

const SKIP = new Set(['node_modules', '.git', 'dist', 'references', 'uploads']);
const markdown = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (SKIP.has(e.name)) return [];
    const path = join(dir, e.name);
    return e.isDirectory() ? markdown(path) : path.endsWith('.md') ? [path] : [];
  });
for (const path of markdown(root)) {
  readFileSync(path, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      for (const [id] of line.matchAll(CITE))
        if (!defined.has(id)) fail(`${relative(root, path)}:${i + 1}: ${id} does not exist`);
    });
}

// ---- 2. decisions ------------------------------------------------------------------------------

const list = read('docs/decisions/LIST.md');
const codes = [...list.matchAll(/^\| ([A-Z]{1,3}\d+[a-z]?) /gm)].map((m) => m[1]);
const rows = new Set(codes);
// A code names one decision: a rule that cites it must not be read two ways.
for (const code of rows)
  if (codes.filter((c) => c === code).length > 1)
    fail(`docs/decisions/LIST.md: decision ${code} is the name of more than one row`);
for (const file of chapters) {
  for (const [, group] of text[file].matchAll(
    /\(((?:[A-Z]{1,3}\d+[a-z]?)(?:(?:, | to )(?:[A-Z]{1,3}\d+[a-z]?|LUN-\d+\.\d+))*)\)/g,
  )) {
    for (const code of group.split(/, | to /).filter((c) => !c.startsWith('LUN-'))) {
      if (!rows.has(code))
        fail(`ai/${file}: cites decision ${code}, which is not a row of docs/decisions/LIST.md`);
    }
  }
}

// ---- 3. statements that must hold together -------------------------------------------------------

const { tokens } = collect(JSON.parse(read('packages/tokens/src/tokens.json')));
const token = Object.fromEntries(tokens.map((t) => [t.name, t]));
const core = tokens.filter((t) => t.top !== 'desktop');
const summary = {
  'ai/README.md': read('ai/README.md'),
  'SKILL.md': read('packages/rules/SKILL.md'),
};
const all = { ...Object.fromEntries(chapters.map((f) => [`ai/${f}`, text[f]])), ...summary };
const holds = (ok, statement) => {
  if (!ok) fail(`contradiction: ${statement}`);
};

// Weights: 400 and 500 everywhere; 600 only in the desktop and web profiles, for what orders and names (LUN-3.12).
const weights = tokens.filter((t) => t.name.startsWith('weight-'));
holds(
  weights
    .filter((t) => t.top !== 'desktop')
    .map((t) => t.token.$value)
    .sort()
    .join() === '400,500',
  'the core weights are 400 and 500',
);
holds(
  weights.filter((t) => t.top === 'desktop').every((t) => t.token.$value === '600'),
  'the desktop profile adds only 600',
);
for (const [file, body] of Object.entries(summary)) {
  holds(
    body.includes(
      '400 and 500; 600 only in the desktop and web profiles, for what orders and names',
    ),
    `${file} states the weights as "400 and 500; 600 only in the desktop and web profiles, for what orders and names"`,
  );
}
for (const [file, body] of Object.entries(all)) {
  holds(
    !/weights? 400 and 500 only|400\/500\b/i.test(body),
    `${file} does not state 400 and 500 as the only weights`,
  );
  if (!['ai/03-typography.md', 'ai/17-desktop-profile.md', ...Object.keys(summary)].includes(file))
    holds(
      !/\b600\b.*weight|weight[^.]*\b600\b/i.test(body),
      `${file} names weight 600 only in chapters 03 and 17 and the summary`,
    );
}

// Shadows: three, named in the core tokens, and only those in chapter 05.
const SHADOWS = ['shadow-card', 'shadow-field-inset', 'shadow-raised-hover'];
holds(
  core
    .filter((t) => t.lun.kind === 'shadow')
    .map((t) => t.name)
    .sort()
    .join() === SHADOWS.join(),
  `the core tokens hold exactly ${SHADOWS.join(', ')}`,
);
holds(
  SHADOWS.every((s) => token[s].lun.desktop !== undefined),
  'the desktop profile carries the three shadows',
);
const named05 = [
  ...new Set([...text['05-form.md'].matchAll(/--(shadow-[a-z-]+)/g)].map((m) => m[1])),
].sort();
holds(
  named05.join() === SHADOWS.join(),
  `chapter 05 names exactly the three shadows (it names ${named05.join(', ')})`,
);
for (const [file, body] of Object.entries(all)) {
  for (const [, name] of body.matchAll(/--(shadow-[a-z-]+)/g))
    holds(SHADOWS.includes(name), `${file} names --${name}, which is not one of the three shadows`);
  holds(!/(only|two) (two )?shadows/i.test(body), `${file} does not speak of two shadows`);
}
for (const [file, body] of Object.entries(summary))
  holds(/three shadows/i.test(body), `${file} names three shadows`);

// Target sizes: 44 on touch and devices; 24 floor in the desktop profile, where a control is as high as its size says (LUN-17.31).
const target = token['target-touch'];
holds(target.token.$value === '44px', 'the core target is 44px');
holds(token['target-floor']?.token.$value === '24px', 'the desktop target is 24px at least');
const height = token['control-height'];
const sized = ['xs', 'desktop', 'm', 'l'].map((s) =>
  parseInt(s === 'desktop' ? height.token.$value : height.lun.sizes[s], 10),
);
holds(
  text['17-desktop-profile.md'].includes(`\`--control-height\` ${sized.join('/')}`),
  `chapter 17 states the control height per size as the tokens do (${sized.join('/')})`,
);
const rail = token['rail-width'];
holds(
  text['17-desktop-profile.md'].includes(
    `XS ${parseInt(rail.lun.sizes.xs, 10)}, S ${parseInt(rail.token.$value, 10)}, M ${parseInt(rail.lun.sizes.m, 10)}, L ${parseInt(rail.lun.sizes.l, 10)}`,
  ),
  'chapter 17 states the Rail per size as the tokens do',
);
for (const [file, body] of Object.entries(all))
  holds(
    !/every control (is )?(≥|at least) ?44/i.test(body),
    `${file} does not ask 44 px of every control regardless of profile`,
  );

// Every shell and Stage decision S1 to S18 is cited by at least one rule.
for (let n = 1; n <= 18; n++)
  holds(
    chapters.some((f) =>
      new RegExp(`\\((?:[A-Z]\\d+[a-z]?, )*S${n}(?:, [A-Z]\\d+[a-z]?)*\\)`).test(text[f]),
    ),
    `decision S${n} is cited by a rule`,
  );

// Nothing is disabled.
for (const [file, body] of Object.entries(all))
  holds(
    !/disabled (until|while|when)|greyed out|grayed out/i.test(body),
    `${file} does not disable an action`,
  );
holds(
  /Nothing is disabled/.test(text['12-shell.md']) &&
    /Nothing is disabled/.test(text['13-rules.md']),
  'chapters 12 and 13 say nothing is disabled',
);

// Radii 8 / 3 / 0.
holds(
  ['8px', '3px', '0px'].join() ===
    ['radius-surface', 'radius-inner', 'radius-none'].map((n) => token[n].token.$value).join(),
  'the radii are 8, 3 and 0',
);
holds(
  /Radii: 8 px[^.]*3 px[^.]*0 at edges/.test(summary['ai/README.md']) &&
    /radii 8 \/ 3 \/ 0/.test(summary['SKILL.md']),
  'the summary states radii 8 / 3 / 0',
);

if (errors.length) {
  console.error(`check:rules failed (${errors.length}):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(
  `check:rules ok: ${defined.size} rule ids in ${chapters.length} chapters, every citation resolves, the statements hold together`,
);
