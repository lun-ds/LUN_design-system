// The product check: a product runs this in its own gate, `node path/to/LUN/tools/product-check.mjs <src folder> [--tokens <file>]...`.
// It finds what an agent tends to get wrong: a raw colour or px length outside the product's token file, more than one primary action in a
// file. It does not read what a view shows.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKIP = new Set(['node_modules', 'dist', 'build', '.git', 'coverage']);
const SOURCE = /\.(css|tsx?|jsx?|html)$/;
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
const LENGTH = /(?<![\w.-])\d*\.?\d+px\b/;
// Gone in 0.9 (docs/UPGRADE-0.9.md): the older measures, and what a line of source can show of the props that went.
const GONE_TOKEN =
  /--(field-height|legacy-inset|gap-compact|icon-rail|icon-list|pad-block|target-min|gap)(?![\w-])/;
const GONE_PROP = [
  [
    /import\s*\{[^}]*\bTag\b[^}]*\}\s*from\s*['"]@lun-ds\/ui/,
    '`Tag` is gone, see docs/UPGRADE-0.9.md',
  ],
  [/<ActionList\b[^>]*\bsurface=/, '`ActionList` has no `surface` option any more'],
  [
    /<TextField\b[^>]*\berror=/,
    '`TextField` has no `error`: set `isInvalid` and `aria-describedby`',
  ],
];

function files(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const path = join(folder, entry.name);
    return entry.isDirectory() ? files(path) : SOURCE.test(entry.name) ? [path] : [];
  });
}

/** The findings of a source folder, as `file:line: what`. `tokens` are the files that may hold raw values. */
export function check(folder, tokens = []) {
  const found = [];
  for (const file of files(folder)) {
    const name = relative(folder, file);
    const isTokenFile = tokens.some((token) => resolve(token) === resolve(file));
    const lines = readFileSync(file, 'utf8').split('\n');
    let primary = 0;
    lines.forEach((line, index) => {
      const at = `${name}:${index + 1}`;
      const code = line.replace(/\/\*.*?\*\//g, '').replace(/^\s*(\/\/|\*).*/, '');
      if (!isTokenFile && file.endsWith('.css') && (COLOUR.test(code) || LENGTH.test(code)))
        found.push(`${at}: a raw value, take a token (${code.trim().slice(0, 60)})`);
      if (GONE_TOKEN.test(code))
        found.push(
          `${at}: an older measure that 0.9 removed, take the system's (docs/UPGRADE-0.9.md)`,
        );
      for (const [pattern, what] of GONE_PROP) if (pattern.test(code)) found.push(`${at}: ${what}`);
      if (/variant=["']primary["']/.test(code)) primary++;
    });
    if (primary > 1) found.push(`${name}: ${primary} primary actions, a view has one (LUN-11.77)`);
  }
  return found;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const tokens = args.flatMap((arg, i) => (arg === '--tokens' ? [args[i + 1]] : []));
  const folder = args.find((arg, i) => !arg.startsWith('--') && args[i - 1] !== '--tokens');
  if (!folder) {
    console.error('Usage: node product-check.mjs <src folder> [--tokens <file>]...');
    process.exit(2);
  }
  const found = check(resolve(folder), tokens);
  console.log(found.length ? found.join('\n') : 'product check: OK');
  process.exitCode = found.length ? 1 : 0;
}
