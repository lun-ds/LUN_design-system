import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ESC,
  PEEK_EMPTY_DEFAULT,
  PeekFrame,
  RailFrame,
  ReturnStack,
  duplicateRailIcons,
  peekIsEmpty,
  returnTarget,
  topEscLayer,
} from '../dist/lun-ui.js';

const noop = () => {};
const layer = (priority, active = true) => ({ priority, active: () => active, dismiss: noop });

test('Esc order: Dialog, then search, then Inspector, then Stage', () => {
  assert.ok(ESC.dialog > ESC.search && ESC.search > ESC.inspector && ESC.inspector > ESC.stage);
  const layers = [ESC.stage, ESC.inspector, ESC.search, ESC.dialog].map((p) => layer(p));
  assert.equal(topEscLayer(layers)?.priority, ESC.dialog);
  assert.equal(topEscLayer(layers.filter((l) => l.priority < ESC.dialog))?.priority, ESC.search);
  assert.equal(topEscLayer([layer(ESC.dialog, false), layer(ESC.stage)])?.priority, ESC.stage);
  assert.equal(topEscLayer([layer(ESC.dialog, false)]), undefined);
});

test('focus return: last in first out, the fallback when nothing is left or the element is gone', () => {
  const stack = new ReturnStack();
  stack.remember('rail');
  stack.remember('workspace');
  assert.equal(stack.recall('main'), 'workspace');
  assert.equal(stack.recall('main'), 'rail');
  assert.equal(stack.recall('main'), 'main');
  assert.equal(
    returnTarget('gone', () => false, 'main'),
    'main',
  );
  assert.equal(
    returnTarget('here', () => true, 'main'),
    'here',
  );
  assert.equal(
    returnTarget(null, () => true, 'main'),
    'main',
  );
});

test('an empty Peek follows the switch, and the default is wide (P2a)', () => {
  assert.equal(PEEK_EMPTY_DEFAULT, 'wide');
  const none = { actions: [], commit: null, remove: null };
  assert.equal(peekIsEmpty(0, none), true);
  assert.equal(peekIsEmpty(1, none), false);
  assert.equal(
    peekIsEmpty(0, { ...none, remove: { label: 'x', icon: 'trash', run: noop } }),
    false,
  );
});

test('a mandatory Rail draws no Home, Back or Close (LUN-17.19, A36a)', () => {
  const html = renderToStaticMarkup(
    React.createElement(RailFrame, {
      label: 'Navigation',
      mandatory: true,
      steps: [{ id: 's', label: 'Step', icon: 'table', run: noop }],
    }),
  );
  const names = [...html.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]).slice(1);
  assert.deepEqual(names, ['Step']);
});

test('one icon names one job in a Rail (LUN-12.18); Back and Close keep theirs', () => {
  const home = { icon: 'network' };
  assert.deepEqual(
    duplicateRailIcons({ home, steps: [{ icon: 'table' }], foot: [{ icon: 'settings' }] }),
    [],
  );
  assert.deepEqual(duplicateRailIcons({ home, steps: [{ icon: 'network' }] }), ['network']);
  assert.deepEqual(
    duplicateRailIcons({ home, leave: { kind: 'back' }, steps: [{ icon: 'arrow-left' }] }),
    ['arrow-left'],
  );
  assert.deepEqual(duplicateRailIcons({ home, search: {}, actions: [{ icon: 'search' }] }), [
    'search',
  ]);
});

test('the Rail puts Home first, then Back or Close, then the steps and the bottom block (LUN-17.6)', () => {
  const names = (leave) => {
    const html = renderToStaticMarkup(
      React.createElement(RailFrame, {
        label: 'Navigation',
        home: { label: 'Home', icon: 'network', run: noop, current: false },
        leave,
        steps: [{ id: 's', label: 'Step', icon: 'table', run: noop }],
        foot: [{ id: 'f', label: 'Settings', icon: 'settings', run: noop }],
      }),
    );
    return [...html.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]).slice(1);
  };
  assert.deepEqual(names(null), ['Home', 'Step', 'Settings']);
  assert.deepEqual(names({ kind: 'back', label: 'Back to Settings', run: noop }), [
    'Home',
    'Back to Settings',
    'Step',
    'Settings',
  ]);
  assert.deepEqual(names({ kind: 'close', label: 'Close Settings', run: noop }).slice(0, 2), [
    'Home',
    'Close Settings',
  ]);
});

test('the Peek keeps its order: sections, actions, the one commit, then remove alone', () => {
  const html = renderToStaticMarkup(
    React.createElement(PeekFrame, {
      sections: [{ id: 'a', label: 'Details', icon: 'info-circle' }],
      navLabel: 'Sections',
      toolbarLabel: 'Actions',
      slots: {
        actions: [{ id: 'add', label: 'Add', icon: 'plus', run: noop }],
        commit: { label: 'Apply', icon: 'check', run: noop },
        remove: { label: 'Delete', icon: 'trash', run: noop },
      },
    }),
  );
  const at = (label) => html.indexOf(`aria-label="${label}"`);
  assert.ok(at('Details') < at('Add') && at('Add') < at('Apply') && at('Apply') < at('Delete'));
  assert.equal((html.match(/data-variant="primary"/g) ?? []).length, 1);
});

test('the frame imports nothing outside packages/ui and carries no product wording (AGENTS.md rule 4)', () => {
  const dir = join(import.meta.dirname, '..', 'src', 'shell');
  const allowed = new Set(['react', 'react-dom', 'react-aria-components']);
  for (const file of readdirSync(dir).filter((name) => /\.(ts|tsx)$/.test(name))) {
    const source = readFileSync(join(dir, file), 'utf8');
    for (const [, from] of source.matchAll(/^(?:import|export)[^'"]*from '([^']+)'/gm)) {
      if (from.startsWith('./')) continue;
      if (from.startsWith('../')) {
        assert.ok(!from.startsWith('../../'), `${file} imports ${from}, outside src`);
        continue;
      }
      assert.ok(allowed.has(from), `${file} imports ${from}`);
    }
    assert.doesNotMatch(source, /useCommands|CommandRegistry|locale/i, file);
  }
});
