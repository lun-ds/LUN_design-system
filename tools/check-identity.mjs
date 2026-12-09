// The identity decks (identity/html) and their PDFs (identity/pdf):
//   1. a deck loads nothing from outside the repository (LUN-3.10 for fonts, and the same for scripts, styles and pictures);
//   2. every file a deck names exists;
//   3. every deck has its PDF, with one page for every slide (run `npm run identity:pdf` after a deck changes).
// node tools/check-identity.mjs   (root: npm run check:identity)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const pages = (bytes) => (bytes.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length;

/** The findings of one deck's HTML, given the folder it stands in. */
export function deckErrors(html, folder, exists = existsSync) {
  const errors = [];
  for (const [, target] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:)?\/\//i.test(target))
      errors.push(`loads ${target} from outside the repository`);
    else if (
      !/^(?:#|data:|mailto:)/.test(target) &&
      !exists(join(folder, target.split('#')[0].split('?')[0]))
    )
      errors.push(`names ${target}, which does not exist`);
  }
  for (const [, target] of html.matchAll(/url\((['"]?)(https?:[^)'"]+)\1\)/g))
    errors.push(`loads ${target} from outside the repository`);
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = join(root, 'identity/html');
  const errors = [];
  const decks = readdirSync(html).filter((file) => file.endsWith('.html'));
  for (const deck of decks) {
    const text = readFileSync(join(html, deck), 'utf8');
    for (const error of deckErrors(text, dirname(join(html, deck))))
      errors.push(`identity/html/${deck}: ${error}`);
    if (!/^\d\d-/.test(deck)) continue;
    const pdf = join(root, 'identity/pdf', deck.replace('.html', '.pdf'));
    const slides = (text.match(/<section\b/g) ?? []).length;
    if (!existsSync(pdf)) errors.push(`identity/pdf: ${deck.replace('.html', '.pdf')} is missing`);
    else if (pages(readFileSync(pdf)) !== slides)
      errors.push(
        `identity/pdf/${deck.replace('.html', '.pdf')} has ${pages(readFileSync(pdf))} pages, the deck ${slides} slides`,
      );
  }
  if (errors.length) {
    console.error(`check:identity failed (${errors.length}):\n  ${errors.join('\n  ')}`);
    process.exit(1);
  }
  console.log(
    `check:identity ok: ${decks.length} decks load nothing from outside and have their PDFs`,
  );
}
