import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cssErrors } from './check-lun-css.mjs';

test('values from tokens pass', () => {
  assert.deepEqual(
    cssErrors('.a { color: var(--text-primary); border-radius: var(--radius-inner); margin: 0; }'),
    [],
  );
});

test('a raw colour, px length and radius each fail', () => {
  assert.match(cssErrors('.a { color: #fff; }')[0], /raw colour/);
  assert.match(cssErrors('.a { background: rgba(0, 0, 0, .2); }')[0], /raw colour/);
  assert.match(cssErrors('.a { padding: 4px; }')[0], /raw px/);
  assert.match(cssErrors('.a { border-radius: 6px; }').join('\n'), /raw radius/);
  assert.match(cssErrors('.a { border-radius: 50%; }')[0], /raw radius/);
});

test('comments and data URLs do not count', () => {
  assert.deepEqual(
    cssErrors('/* 4px #fff */\n.a { src: url(data:font/woff2;base64,AAA#1px); }'),
    [],
  );
});

test('a raw line height and font weight fail, a breakpoint passes', () => {
  assert.match(cssErrors('.a { line-height: 1.4; }')[0], /raw line height/);
  assert.match(cssErrors('.a { font-weight: 700; }')[0], /raw font weight/);
  assert.deepEqual(cssErrors('.a { line-height: var(--text-control-leading); }'), []);
  assert.deepEqual(cssErrors('@media (max-width: 680px) {\n.a { margin: 0; }\n}'), []);
});
