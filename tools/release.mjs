// Releases every package in one version (owner decisions E9, E10):
//   npm run release -- <x.y.z>
// sets the version, packs and checks (pack:all, consumer check), publishes to npm (public, under the scope
// @lun-ds), commits, tags v<x.y.z> and attaches the archives with SHA256SUMS to a GitHub release.
// The one who releases is logged in to npm (`npm login`) and to GitHub (`gh auth login`); npm asks for
// the second factor itself. No token is read, written or passed by this script.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const version = process.argv[2];
const npm = process.env.npm_execpath;
if (!npm || !/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  console.error('usage: npm run release -- <x.y.z>');
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', ...options });
  if (result.status !== 0) {
    console.error(`release stopped at: ${command} ${args[0] ?? ''}`);
    process.exit(result.status || 1);
  }
  return result;
}
const node = (args, options) => run(process.execPath, [npm, ...args], options);
const capture = (command, args) => spawnSync(command, args, { cwd: root, encoding: 'utf8' });

if (capture('git', ['status', '--porcelain']).stdout.trim()) {
  console.error('Commit or stash your changes first.');
  process.exit(1);
}
if (capture('git', ['tag', '--list', `v${version}`]).stdout.trim()) {
  console.error(`v${version} exists.`);
  process.exit(1);
}
if (spawnSync(process.execPath, [npm, 'whoami'], { cwd: root, encoding: 'utf8' }).status !== 0) {
  console.error('No npm login: run `npm login` as a member of the organisation lun-ds.');
  process.exit(1);
}
if (capture('gh', ['auth', 'status']).status !== 0) {
  console.error('No GitHub login: run `gh auth login`.');
  process.exit(1);
}

run(process.execPath, ['tools/version.mjs', version]);
node(['install', '--no-audit', '--no-fund', '--prefer-offline']);
node(['run', 'pack:all']);
node(['run', 'check:consumer']);

const release = join(root, 'release');
for (const archive of readdirSync(release)
  .filter((f) => f.endsWith('.tgz'))
  .sort())
  node(['publish', join(release, archive), '--access', 'public']);

run('git', ['add', '-A']);
if (capture('git', ['status', '--porcelain']).stdout.trim())
  run('git', ['commit', '-q', '-m', `release v${version}`]);
run('git', ['tag', `v${version}`]);
run('git', ['push', '-q', 'origin', 'HEAD', `v${version}`]);
const assets = readdirSync(join(root, 'release')).map((f) => join('release', f));
run('gh', [
  'release',
  'create',
  `v${version}`,
  ...assets,
  '--title',
  `LUN ${version}`,
  '--notes',
  `All packages at ${version}. Hashes in SHA256SUMS. Install: docs/USING.md.`,
]);
console.log(`\nreleased v${version}: ${readFileSync(join(root, 'release', 'SHA256SUMS'), 'utf8')}`);
