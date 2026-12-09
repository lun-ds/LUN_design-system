// The parity gate (LUN-18.2): what the React binding renders is the markup of the fixture, and the fixtures are
// the whole contract (every file in contract/ is used here, every case here has its file).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as web from '../dist/index.js';
import { normalizeHtml, sameMarkup } from '../contract/compare.mjs';
import { cases as cases_ } from '../contract/cases.mjs';

const folder = new URL('../contract/', import.meta.url);
const fixture = (name) => readFileSync(new URL(`${name}.html`, folder), 'utf8');
const cases = cases_(h, web);

for (const [name, element] of Object.entries(cases)) {
  test(`${name}: the React binding writes the fixture's markup`, () => {
    const { same, difference } = sameMarkup(renderToStaticMarkup(element()), fixture(name));
    assert.ok(same, difference);
  });
}

test('every fixture has a case and every case a fixture', () => {
  const files = readdirSync(folder)
    .filter((f) => f.endsWith('.html'))
    .map((f) => f.replace(/\.html$/, ''))
    .sort();
  assert.deepEqual(files, Object.keys(cases).sort());
});

test('a fixture holds no inline style, no script and no icon font (LUN-18.2, LUN-18.4)', () => {
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(new URL(file, folder), 'utf8');
    assert.doesNotMatch(html, /\sstyle=|<script|class="[^"]*\b(?:iconoir|ti)\b/, file);
    for (const [, classes] of html.matchAll(/class="([^"]+)"/g))
      for (const name of classes.split(/\s+/)) assert.match(name, /^lun-/, `${file}: ${name}`);
  }
});

test('every class a fixture uses is styled in web.css', () => {
  const css = readFileSync(new URL('../dist/web.css', import.meta.url), 'utf8');
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.html')))
    for (const [, classes] of readFileSync(new URL(file, folder), 'utf8').matchAll(
      /class="([^"]+)"/g,
    ))
      for (const name of classes.split(/\s+/))
        assert.ok(css.includes(`.${name}`), `${file}: .${name}`);
});

test('the comparator ignores order, whitespace and comments, and finds a difference', () => {
  assert.ok(
    sameMarkup(
      '<a class="b a" href="/x">Go</a>',
      '<!-- c --><a  href="/x"   class="a  b">\n Go </a>',
    ).same,
  );
  assert.ok(sameMarkup('<path d="M0 0"></path>', '<path d="M0 0"/>').same);
  assert.ok(sameMarkup('<p>Tom &amp; Jerry&#x27;s</p>', "<p>Tom & Jerry's</p>").same);
  assert.match(sameMarkup('<a href="/x">Go</a>', '<a href="/y">Go</a>').difference, /line 1/);
  assert.notEqual(normalizeHtml('<a>1</a>'), normalizeHtml('<a>2</a>'));
});
