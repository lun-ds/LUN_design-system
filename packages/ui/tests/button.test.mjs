import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, IconButton } from '../dist/lun-ui.js';

const html = (element) => renderToStaticMarkup(element);

test('a Button with `href` is a link drawn as a button, and never a submit', () => {
  const link = html(
    React.createElement(Button, { href: '/guide', variant: 'solid', type: 'submit' }, 'Open'),
  );
  assert.match(link, /^<a /);
  assert.match(link, /href="\/guide"/);
  assert.match(link, /class="ui-button/);
  assert.match(link, /data-variant="solid"/);
  assert.doesNotMatch(link, /type=|<button/);
});

test('a Button without `href` stays a button', () => {
  assert.match(html(React.createElement(Button, null, 'Open')), /^<button /);
});

test('an IconButton with `href` is a link that keeps its name and its classes', () => {
  const link = html(
    React.createElement(IconButton, {
      href: '/guide',
      icon: 'arrow-right',
      label: 'Open the guide',
    }),
  );
  assert.match(link, /<a /);
  assert.match(link, /aria-label="Open the guide"/);
  assert.match(link, /ui-button ui-icon-button/);
});
