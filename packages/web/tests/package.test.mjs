import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('every export has a declaration', async () => {
  const mod = await import('../dist/index.js');
  const dts = readFileSync(new URL('../dist/index.d.ts', import.meta.url), 'utf8');
  for (const name of [
    'Button',
    'Breadcrumb',
    'Pagination',
    'ProjectCard',
    'SiteFooter',
    'SiteHeader',
    'TextField',
    'Select',
    'Checkbox',
    'SearchField',
    'Section',
    'Hero',
    'Showreel',
    'Article',
    'Quote',
    'Figure',
    'Tags',
    'Tabs',
    'Video',
  ])
    assert.ok(name in mod && dts.includes(name), name);
  for (const line of dts.split('\n').filter((l) => l.startsWith('export') && l.includes(' from ')))
    assert.ok(
      existsSync(new URL('../dist/' + line.match(/'\.\/(.+)'/)[1] + '.d.ts', import.meta.url)),
      line,
    );
});

test('the bundle loads nothing remote, leaves React to the product and writes no inline style', () => {
  const js = readFileSync(new URL('../dist/index.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /https?:\/\/(?!www\.w3\.org)/);
  assert.match(js, /from "react\/jsx-runtime"|from "react"/);
  assert.doesNotMatch(js, /\bstyle:/);
});

test('web.css ships and holds only tokens: no raw colour or length', () => {
  const css = readFileSync(new URL('../dist/web.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\b\d+px\b/i);
});
