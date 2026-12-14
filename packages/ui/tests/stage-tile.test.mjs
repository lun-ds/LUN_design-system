import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StageTile } from '../dist/lun-ui.js';

const tile = (props) => renderToStaticMarkup(React.createElement(StageTile, props, null));

test('a tile with onPress is one button, the title, and its tools and action stay outside it', () => {
  const html = tile({
    title: 'Harbor',
    onPress: () => {},
    tools: React.createElement('button', { 'aria-label': 'Edit' }),
    action: React.createElement('button', null, 'Share'),
  });
  assert.equal((html.match(/class="stage-tile-press"/g) ?? []).length, 1);
  assert.match(html, /<h2[^>]*><button[^>]*class="stage-tile-press"[^>]*>Harbor<\/button><\/h2>/);
  assert.match(html, /data-pressable="true"/);
  // Nothing interactive inside the press button, and the title comes before the tools in the reading order.
  assert.ok(html.indexOf('stage-tile-press') < html.indexOf('stage-tile-tools'));
});

test('a tile without onPress, or without a title to name the press, is not pressable', () => {
  assert.doesNotMatch(tile({ title: 'Harbor' }), /stage-tile-press|data-pressable/);
  assert.doesNotMatch(tile({ onPress: () => {} }), /stage-tile-press|data-pressable/);
});
