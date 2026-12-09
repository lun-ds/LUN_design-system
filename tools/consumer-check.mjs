// Installs the archives from release/ into an empty project outside the repository and uses them
// the way a product does. Run `npm run pack:all` first.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const release = join(root, 'release');
const npm = process.env.npm_execpath;
if (!npm) {
  console.error('Run this through `npm run check:consumer`.');
  process.exit(1);
}
const archives = readdirSync(release)
  .filter((f) => f.endsWith('.tgz'))
  .map((f) => join(release, f));
if (archives.length === 0) {
  console.error('No archives in release/. Run `npm run pack:all`.');
  process.exit(1);
}

const project = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'lun-consumer-'));
try {
  writeFileSync(
    join(project, 'package.json'),
    JSON.stringify({ name: 'lun-consumer', private: true, type: 'module' }),
  );
  const install = spawnSync(
    process.execPath,
    [
      npm,
      'install',
      '--no-audit',
      '--no-fund',
      '--prefer-offline',
      'react@19.3.1',
      'react-dom@19.3.1',
      ...archives,
    ],
    { cwd: project, stdio: 'inherit' },
  );
  if (install.status !== 0) process.exit(install.status || 1);
  writeFileSync(
    join(project, 'check.mjs'),
    `
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, StageFrame } from '@lun-ds/ui';
const require = createRequire(import.meta.url);
const tokens = readFileSync(require.resolve('@lun-ds/tokens/colors.css'), 'utf8');
assert.ok(tokens.includes('--action'), 'tokens');
for (const w of ['Regular', 'Medium', 'SemiBold'])
  readFileSync(require.resolve('@lun-ds/tokens/fonts/DINish-' + w + '.woff2'));
assert.match(readFileSync(require.resolve('@lun-ds/tokens/fonts.css'), 'utf8'), /DINish/, 'font');
readFileSync(require.resolve('@lun-ds/ui/styles.css'));
const index = JSON.parse(readFileSync(require.resolve('@lun-ds/rules/index.json'), 'utf8'));
assert.equal(index.chapters.length, 18, 'rules');
readFileSync(require.resolve('@lun-ds/rules/' + index.chapters[11].file));
const html = renderToStaticMarkup(React.createElement(StageFrame, { title: 'Settings' }, React.createElement(Button, null, 'Save')));
assert.match(html, /Settings/); assert.match(html, /Save/);
const web = await import('@lun-ds/web');
assert.match(renderToStaticMarkup(React.createElement(web.Breadcrumb, { items: [{ label: 'Home', href: '/' }, { label: 'Work' }] })), /Work/);
// The contract is usable without React: a fixture and the comparator come with the package.
const { sameMarkup } = await import('@lun-ds/web/contract/compare');
const fixture = readFileSync(require.resolve('@lun-ds/web/contract/button.primary.html'), 'utf8');
assert.ok(sameMarkup(renderToStaticMarkup(React.createElement(web.Button, null, 'Start')), fixture).same, 'web contract');
assert.ok(sameMarkup('<button class="lun-button" data-variant="primary" data-size="md" type="button">Stop</button>', fixture).same === false, 'web contract finds a difference');
readFileSync(require.resolve('@lun-ds/web/web.css'));
readFileSync(require.resolve('@lun-ds/tokens/density.css'));
console.log('consumer check passed: tokens, rules, ui and web installed and used');
`,
  );
  const check = spawnSync(process.execPath, ['check.mjs'], { cwd: project, stdio: 'inherit' });
  process.exitCode = check.status ?? 1;
} finally {
  rmSync(project, { recursive: true, force: true });
}
