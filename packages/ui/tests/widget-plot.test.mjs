import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WidgetPlot } from '../dist/lun-ui.js';

const points = (props) =>
  renderToStaticMarkup(React.createElement(WidgetPlot, { label: 'Level', ...props })).match(
    /points="([^"]*)"/,
  )?.[1];

test('a plot joins its values; with `step` each value is held up to the next one', () => {
  assert.equal(points({ points: [0, 10, 5], min: 0, max: 10 }), '0,100 50,0 100,50');
  assert.equal(
    points({ points: [0, 10, 5], min: 0, max: 10, step: true }),
    '0,100 50,100 50,0 100,0 100,50',
  );
});

test('a value that is not a number is left out, and a step holds the one before it', () => {
  assert.equal(
    points({ points: [0, Number.NaN, 10], min: 0, max: 10, step: true }),
    '0,100 100,100 100,0',
  );
});
