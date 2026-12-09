// Builds, tests and packs every package into release/, and writes the SHA-256 of each archive.
// Products pin an archive by this hash (owner decision E3: private, an archive per version).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const release = join(root, 'release');
const npm = process.env.npm_execpath;
if (!npm) {
  console.error('Run this through `npm run pack:all`.');
  process.exit(1);
}

function run(args) {
  // Security: npm is started through its JS entry point, so no shell parses the arguments.
  const result = spawnSync(process.execPath, [npm, ...args], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

// One version for all packages (owner, 2026-11-13).
const workspaceDirs = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).workspaces;
const versions = new Map(
  workspaceDirs.map((d) => {
    const p = JSON.parse(readFileSync(join(root, d, 'package.json'), 'utf8'));
    return [p.name, p.version];
  }),
);
if (new Set(versions.values()).size !== 1) {
  console.error(
    'Packages differ in version:',
    Object.fromEntries(versions),
    '\nRun npm run version:set -- <x.y.z>.',
  );
  process.exit(1);
}

run(['run', 'build']);
run(['test']);
rmSync(release, { recursive: true, force: true });
mkdirSync(release);
const workspaces = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).workspaces;
for (const workspace of workspaces) run(['pack', `./${workspace}`, '--pack-destination', release]);
const sums = readdirSync(release)
  .filter((f) => f.endsWith('.tgz'))
  .sort()
  .map(
    (f) =>
      `${createHash('sha256')
        .update(readFileSync(join(release, f)))
        .digest('hex')}  ${f}`,
  );
writeFileSync(join(release, 'SHA256SUMS'), sums.join('\n') + '\n');
console.log(`\n${sums.join('\n')}`);
