// Sets one version on every package and on every dependency between them (one version for all).
//   npm run version:set -- 0.2.0
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const version = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(version ?? '')) {
  console.error('usage: npm run version:set -- <x.y.z>');
  process.exit(1);
}
const dirs = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).workspaces;
const files = dirs.map((d) => join(root, d, 'package.json'));
const names = new Set(files.map((f) => JSON.parse(readFileSync(f, 'utf8')).name));
for (const file of files) {
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  pkg.version = version;
  for (const field of ['dependencies', 'peerDependencies', 'devDependencies'])
    for (const dep of Object.keys(pkg[field] ?? {})) if (names.has(dep)) pkg[field][dep] = version;
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
}
console.log(`set ${version} on ${files.length} packages`);
