// LUN rule check on the CSS of the package, the gallery and the Lab: outside
// packages/ui/src/tokens.css there is no raw colour, px length, border radius, line height or font weight;
// every value comes from a token. Breakpoints in @media are lengths of the window, not of LUN, and pass.
// The document page of the Lab (lab-paper.css) sets content in its own scale and is left out (X1).
// node tools/check-lun-css.mjs   (root: npm run check:lun-css)
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = join(root, 'packages/ui/src');
const gallery = join(root, 'gallery/src');
const web = join(root, 'packages/web/src');
/** Stylesheets that set values of their own on purpose: the faces declared in base.css, the document page's content scale. */
const OWN = new Set(['lab-paper.css']);

const COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/;
const LENGTH = /(?<![\w.-])\d*\.?\d+px\b/;
const LEADING = /(?<![\w-])line-height\s*:\s*\d/;
const WEIGHT = /(?<![\w-])font-weight\s*:\s*\d/;

/** The findings of one stylesheet, as `line: what`. */
export function cssErrors(css) {
  const errors = [];
  // Comments are blanked, not removed, so line numbers hold.
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  let face = false;
  clean.split('\n').forEach((line, index) => {
    const at = index + 1;
    const code = line.replace(/url\([^)]*\)/g, 'url()');
    if (/^\s*@media\b/.test(code)) return;
    // A font face declares which weight a file holds; that is the face's own fact, not a style.
    if (/@font-face/.test(code)) face = true;
    if (face && /}/.test(code)) face = false;
    if (COLOUR.test(code)) errors.push(`${at}: raw colour in "${line.trim()}"`);
    if (LENGTH.test(code)) errors.push(`${at}: raw px in "${line.trim()}"`);
    if (LEADING.test(code)) errors.push(`${at}: raw line height in "${line.trim()}"`);
    if (WEIGHT.test(code) && !face) errors.push(`${at}: raw font weight in "${line.trim()}"`);
    for (const [, value] of code.matchAll(/border(?:-[a-z]+)*-radius\s*:\s*([^;}]+)/g))
      if (!/var\(/.test(value) && !['0', 'inherit'].includes(value.trim()))
        errors.push(`${at}: raw radius "${value.trim()}"`);
  });
  return errors;
}

function stylesheets(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'assets' ? [] : stylesheets(path);
    return entry.name.endsWith('.css') && entry.name !== 'tokens.css' && !OWN.has(entry.name)
      ? [path]
      : [];
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = [...stylesheets(source), ...stylesheets(web), ...stylesheets(gallery)];
  const errors = files.flatMap((file) =>
    cssErrors(readFileSync(file, 'utf8')).map((error) => `${relative(root, file)}:${error}`),
  );
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log(
      `Checked ${files.length} stylesheets of packages/ui, packages/web and the gallery for raw values: OK`,
    );
  }
}
