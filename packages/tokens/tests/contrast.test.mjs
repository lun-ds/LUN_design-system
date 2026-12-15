// WCAG contrast of every text and control pairing in every mode, from the generated CSS.
// A pairing that fails today is listed in KNOWN with
// the decision row that fixes it (docs/decisions/LIST.md); the suite fails when a NEW pairing fails,
// and when a known one passes without its entry being removed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defaultRoot } from '../scripts/generate.mjs';
import { parseCss } from '../scripts/css-parse.mjs';

const css = (file) => parseCss(readFileSync(new URL(file, `file://${defaultRoot}/`), 'utf8'));
const colors = css('tokens/colors.css');
const desktop = css('packages/ui/src/tokens.css');

const scope = (...rules) => {
  const map = new Map();
  for (const rule of rules) for (const [k, v] of rule) map.set(k, v);
  return map;
};
const modes = {
  light: scope(colors.get('|:root')),
  dark: scope(colors.get('|:root'), colors.get('|[data-theme="dark"]')),
  eink: scope(colors.get('|:root'), colors.get('|[data-surface="eink"]')),
  desktop: scope(desktop.get('|:root')),
};

function resolve(map, name, depth = 0) {
  const value = map.get(`--${name}`);
  if (value === undefined) throw new Error(`Unknown token --${name}`);
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(value);
  if (ref) {
    if (depth > 10) throw new Error(`Cycle at --${name}`);
    return resolve(map, ref[1], depth + 1);
  }
  if (!/^#[0-9a-f]{6}$/.test(value)) throw new Error(`--${name} is not a colour: ${value}`);
  return value;
}
function luminance(hex) {
  const channel = (i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const SURFACES = ['surface-page', 'surface-block', 'surface-selected'];
function pairings(mode) {
  const list = [];
  const add = (fg, bg, min, kind) => list.push({ mode, fg, bg, min, kind });
  for (const fg of ['text-primary', 'text-secondary', 'text-tertiary', 'text-danger'])
    for (const bg of SURFACES) add(fg, bg, 4.5, 'text');
  add('action-ink', 'action', 4.5, 'text');
  add('control-on-ink', 'control-on', 4.5, 'text');
  for (const s of ['danger', 'warning', 'info', 'success'])
    add(`signal-${s}-ink`, `signal-${s}`, 4.5, 'text');
  for (const bg of SURFACES) add('focus-ring', bg, 3, 'non-text');
  if (mode === 'eink') add('line', 'surface-page', 3, 'non-text');
  if (mode === 'desktop') {
    for (const bg of SURFACES) add('line-control', bg, 3, 'non-text');
    for (const c of ['media', 'work', 'workshop', 'field', 'system'])
      add(`category-${c}`, `category-${c}-subtle`, 4.5, 'text');
  }
  return list;
}

// Pairings that fail today. Key: "mode: foreground on background" -> the decision row that fixes it.
// Applied: K1, K2, K4 and K5 (text-secondary in dark) in the source; what is left needs the owner:
// Empty since the owner's decisions of 2026-11-15 (K5 signal ink tokens, K2 dark Volcano 400, K6 dark secondary n850).
const KNOWN = new Map([]);

const results = Object.keys(modes).flatMap((mode) =>
  pairings(mode).map((p) => ({
    ...p,
    key: `${p.mode}: ${p.fg} on ${p.bg}`,
    ratio: contrast(resolve(modes[mode], p.fg), resolve(modes[mode], p.bg)),
  })),
);

test('contrast of every text and control pairing, with the known failures listed', () => {
  const failing = results.filter((r) => r.ratio < r.min);
  console.log(
    `\n${results.length} pairings in ${Object.keys(modes).join(', ')}; ${failing.length} fail today:`,
  );
  for (const r of failing)
    console.log(
      `  ${r.key}: ${r.ratio.toFixed(2)}:1, needs ${r.min}:1 (${KNOWN.get(r.key) ?? 'NEW'})`,
    );
  const unexpected = failing
    .filter((r) => !KNOWN.has(r.key))
    .map((r) => `${r.key} ${r.ratio.toFixed(2)}:1`);
  const fixed = [...KNOWN.keys()].filter((k) => !failing.some((r) => r.key === k));
  assert.deepEqual(
    unexpected,
    [],
    'new failing pairings: fix the token or record the decision row that will',
  );
  assert.deepEqual(fixed, [], 'these known pairings pass now: remove them from KNOWN');
});

test('every known failure names a decision row of the list', () => {
  const list = readFileSync(join(defaultRoot, 'docs/decisions/LIST.md'), 'utf8');
  for (const note of new Set(KNOWN.values())) {
    const row = /^[A-Z]\d+/.exec(note)?.[0];
    if (row) assert.match(list, new RegExp(`\\| ${row} `), row);
  }
});

// The colours of code (LUN-11.115) stand on the field's ground, the page surface, in the desktop profile's light and dark.
test('the syntax colours reach 4.5:1 on the field in light and dark', () => {
  const dark = scope(desktop.get('|:root'), desktop.get("|[data-theme='dark']"));
  for (const [mode, map] of [
    ['light', modes.desktop],
    ['dark', dark],
  ])
    for (const name of ['keyword', 'string', 'number', 'name']) {
      const ratio = contrast(resolve(map, `syntax-${name}`), resolve(map, 'surface-page'));
      assert.ok(ratio >= 4.5, `${mode}: syntax-${name} ${ratio.toFixed(2)}:1`);
    }
});

test('the pairings are computed for every mode', () => {
  for (const mode of Object.keys(modes))
    assert.ok(
      results.some((r) => r.mode === mode),
      mode,
    );
});
