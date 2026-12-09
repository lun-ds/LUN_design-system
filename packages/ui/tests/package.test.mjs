import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Button,
  TextField,
  StageFrame,
  StageSections,
  StageSection,
  ActionList,
  RadioGroup,
  SegmentedControl,
  NumberField,
  SearchField,
  StatusGroup,
  StatusList,
  StatusRow,
  Tabs,
  TabPanel,
  resolveDensity,
} from '../dist/lun-ui.js';
test('shared controls retain accessible labels and disabled semantics', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      'div',
      {},
      React.createElement(Button, { isDisabled: true }, 'Save'),
      React.createElement(TextField, {
        label: 'Project name',
        showLabel: true,
        value: 'Example',
        onChange() {},
      }),
    ),
  );
  assert.match(html, /disabled/);
  assert.match(html, /Project name/);
  assert.match(html, /value="Example"/);
});
test('Stage slots produce headings and named sections without product imports', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      StageFrame,
      { title: 'Settings' },
      React.createElement(
        StageSections,
        {},
        React.createElement(StageSection, { title: 'Display' }, 'Options'),
      ),
    ),
  );
  assert.match(html, /Settings/);
  assert.match(html, /aria-label="Display"/);
});
test('density follows the reviewed breakpoints; independent tokens remain exported', () => {
  for (const [width, size] of [
    [1000, 'xs'],
    [1280, 's'],
    [1920, 'm'],
    [2560, 'l'],
  ])
    assert.equal(resolveDensity('auto', width), size);
  assert.equal(resolveDensity('small', 3000), 's');
  const css = readFileSync(new URL('../dist/tokens.css', import.meta.url), 'utf8');
  for (const role of [
    '--focus-ring',
    '--weight-strong',
    '--target-floor',
    '--rail-width',
    '--shadow-card',
  ])
    assert.ok(css.includes(role));
  assert.ok(
    readFileSync(new URL('../dist/lun-ui.css', import.meta.url), 'utf8').includes(
      'data:font/woff2',
    ),
  );
});

const render = (element) => renderToStaticMarkup(element);
test('Button takes variant, not tone', () => {
  const html = render(React.createElement(Button, { variant: 'primary' }, 'Save'));
  assert.match(html, /data-variant="primary"/);
  assert.doesNotMatch(html, /data-tone/);
});
test('an empty RadioGroup or StatusList renders nothing, never an empty block', () => {
  assert.equal(
    render(
      React.createElement(RadioGroup, { label: 'Pick', options: [], value: '', onChange() {} }),
    ),
    '',
  );
  assert.equal(render(React.createElement(StatusList, {})), '');
  assert.equal(render(React.createElement(StatusList, {}, [])), '');
});
test('an ActionList renders its rows without a selection, and nothing when empty', () => {
  assert.equal(
    render(React.createElement(ActionList, { label: 'Do', actions: [], onAction() {} })),
    '',
  );
  const html = render(
    React.createElement(ActionList, {
      label: 'Do',
      actions: [{ id: 'a', label: 'Open', description: 'now' }],
      onAction() {},
    }),
  );
  assert.match(html, /role="listbox"/);
  assert.match(html, /Open/);
  assert.match(html, /now/);
  assert.doesNotMatch(html, /aria-selected="true"/);
  // A bare row is never taken for text: without an icon of its own it ends with the arrow.
  assert.equal(html.match(/class="ui-icon"/g)?.length, 1);
});
test('a RadioGroup row names itself with its description, and StatusList holds StatusRows', () => {
  const html = render(
    React.createElement(RadioGroup, {
      label: 'Languages',
      options: [{ id: 'de', label: 'German', description: 'de' }],
      value: 'de',
      onChange() {},
    }),
  );
  assert.match(html, /role="radiogroup"/);
  assert.match(html, /<label[^>]*>.*German.*de/s);
  // Every row keeps the sign's place, chosen or not; the circle is drawn by the stylesheet.
  assert.equal(html.match(/class="ui-radio-slot" aria-hidden="true"/g)?.length, 1);
  assert.doesNotMatch(html, /ui-icon/);
  const list = render(
    React.createElement(
      StatusList,
      {},
      React.createElement(StatusRow, { label: 'Name', value: 'Atlas' }),
    ),
  );
  assert.match(
    list,
    /<dl class="ui-status-list"><div class="ui-status-row"><dt>Name<\/dt><dd>Atlas<\/dd>/,
  );
});
test('Tabs render the panel their tab points to', () => {
  const html = render(
    React.createElement(
      Tabs,
      { label: 'Views', value: 'one', onChange() {}, options: [{ id: 'one', label: 'One' }] },
      React.createElement(TabPanel, { id: 'one' }, 'First'),
    ),
  );
  const controls = html.match(/aria-controls="([^"]+)"/)?.[1];
  assert.ok(controls);
  assert.ok(html.includes(`id="${controls}"`));
  assert.match(html, /role="tabpanel"/);
});
test('Tabs that close name the unsaved tab and hide the cross from a screen reader', () => {
  const html = render(
    React.createElement(
      Tabs,
      {
        label: 'Files',
        value: 'one',
        onChange() {},
        onClose() {},
        closeLabel: 'Close',
        options: [{ id: 'one', label: 'One', unsaved: 'Unsaved changes' }],
      },
      React.createElement(TabPanel, { id: 'one' }, 'First'),
    ),
  );
  assert.match(html, /aria-label="Unsaved changes"/);
  assert.match(html, /class="ui-tab-sign ui-tab-close" aria-hidden="true"/);
});
test('the old names are gone', async () => {
  const mod = await import('../dist/lun-ui.js');
  for (const name of ['ChoiceList', 'FactsBlock', 'Facts']) assert.equal(name in mod, false);
});

test('groups of facts make each group its own list, and the layout is named only where it differs', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      StatusList,
      { grey: 'names', values: 'column' },
      React.createElement(
        StatusGroup,
        { title: 'File' },
        React.createElement(StatusRow, { label: 'Rows', value: '12' }),
      ),
      React.createElement(StatusGroup, { title: 'Empty' }),
    ),
  );
  assert.match(
    html,
    /^<div class="ui-status-list" data-grouped="true" data-grey="names" data-values="column"><section class="ui-status-group"><h3 class="ui-heading ui-status-title">File<\/h3><dl class="ui-status-facts">/,
  );
  assert.doesNotMatch(html, /Empty/);
  // Grey and the place of a value belong to the layout with one line.
  const stacked = renderToStaticMarkup(
    React.createElement(
      StatusList,
      { layout: 'stacked', grey: 'all', values: 'column' },
      React.createElement(StatusRow, { label: 'Rows', value: '12' }),
    ),
  );
  assert.match(stacked, /^<dl class="ui-status-list" data-layout="stacked"><div/);
});

test('a SegmentedControl is a radio group in a line, and nothing without options', () => {
  assert.equal(
    render(
      React.createElement(SegmentedControl, { label: 'Do', options: [], value: '', onChange() {} }),
    ),
    '',
  );
  const html = render(
    React.createElement(SegmentedControl, {
      label: 'Viewport',
      options: [
        { id: 'a', label: 'Desktop', icon: 'device-desktop' },
        { id: 'b', label: 'Phone', icon: 'device-mobile' },
      ],
      value: 'a',
      onChange() {},
      iconOnly: true,
    }),
  );
  assert.match(html, /role="radiogroup"/);
  assert.match(html, /aria-orientation="horizontal"/);
  // An icon alone keeps its label as its name.
  assert.match(html, /aria-label="Phone"/);
  assert.doesNotMatch(html, /ui-segment-name/);
});

test('field additions are written only where asked, and a NumberField is a spin button', () => {
  const plain = render(React.createElement(TextField, { label: 'Name', defaultValue: 'Ada' }));
  assert.doesNotMatch(plain, /ui-field-end|ui-field-unit|data-ends/);
  const added = render(
    React.createElement(TextField, {
      label: 'Search',
      icon: 'search',
      unit: 'ms',
      clearLabel: 'Clear',
      defaultValue: 'Atlas',
    }),
  );
  assert.match(added, /data-icon="true"/);
  assert.match(added, /class="ui-field-unit"[^>]*>ms</);
  assert.match(added, /aria-label="Clear"/);
  // A cross only while the field holds something.
  const empty = render(React.createElement(TextField, { label: 'Search', clearLabel: 'Clear' }));
  assert.doesNotMatch(empty, /aria-label="Clear"/);
  const number = render(
    React.createElement(NumberField, {
      label: 'Width',
      value: 1280,
      onChange() {},
      minValue: 0,
      maxValue: 4096,
      unit: 'px',
    }),
  );
  assert.match(number, /aria-roledescription="Number field"/);
  assert.match(number, /class="ui-field-unit"[^>]*>px</);
});

test('a SearchField is a search box with the icon and the cross, named by its placeholder', () => {
  const html = render(
    React.createElement(SearchField, {
      label: 'Search projects',
      clearLabel: 'Clear',
      defaultValue: 'atlas',
    }),
  );
  assert.match(html, /type="search"/);
  assert.match(html, /placeholder="Search projects"/);
  assert.match(html, /data-icon="true"/);
  assert.match(html, /aria-label="Clear"/);
  // Nothing typed: no cross, and no name shown above.
  const empty = render(
    React.createElement(SearchField, { label: 'Search projects', clearLabel: 'Clear' }),
  );
  assert.doesNotMatch(empty, /aria-label="Clear"/);
  assert.doesNotMatch(empty, /class="ui-label"/);
});
