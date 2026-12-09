// Licence check of the production dependencies. Reads package-lock.json: every package that
// is not dev-only must carry a licence of the allowlist. The lockfile's
// `dev` flag is what separates what ships from what builds. Workspace packages are LUN's own.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export const allowed = new Set([
  'MIT',
  'Apache-2.0',
  'Apache-2.0 OR MIT',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'MPL-2.0',
  'Zlib',
  'Unicode-3.0',
]);
// Review changes to this exact package and licence list.
export const exceptions = new Map([['node_modules/tslib', '0BSD']]);

export function licenseErrors(lock) {
  const errors = [];
  let checked = 0;
  for (const [name, pkg] of Object.entries(lock.packages)) {
    if (!name || pkg.link || name.startsWith('packages/') || pkg.dev) continue;
    checked += 1;
    if (allowed.has(pkg.license) || (exceptions.has(name) && exceptions.get(name) === pkg.license))
      continue;
    errors.push(`${name}: ${pkg.license ?? 'missing licence'}`);
  }
  return { errors, checked };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  const { errors, checked } = licenseErrors(lock);
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log(`Checked ${checked} production npm package licences: OK`);
  }
}
