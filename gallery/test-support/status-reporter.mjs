// Writes gallery/status.json from a Playwright run: for every gallery page, whether its axe, screenshot
// and keyboard checks passed in every view and size. tools/inventory.mjs turns that into the status of a
// component; only a page that passes all three is `stable`. Test titles are
// `<check> | <page> | <size> | <view>`. A page that was not run keeps its earlier entry; a check that
// was only skipped (screenshots off macOS) keeps it too.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../status.json', import.meta.url));
const CHECKS = ['axe', 'screenshot', 'keyboard'];

export default class StatusReporter {
  results = new Map();
  onTestEnd(test, result) {
    const [check, page] = test.title.split(' | ');
    if (!CHECKS.includes(check) || !page) return;
    const key = `${page}|${check}`;
    const known = result.annotations?.some((a) => a.type === 'axe-known');
    const outcome =
      result.status === 'skipped'
        ? 'skipped'
        : result.status === 'passed'
          ? known
            ? 'known'
            : 'pass'
          : 'fail';
    const rank = { fail: 3, known: 2, pass: 1, skipped: 0 };
    const previous = this.results.get(key);
    if (!previous || rank[outcome] > rank[previous]) this.results.set(key, outcome);
  }
  onEnd() {
    let status = { pages: {} };
    try {
      status = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      /* first run */
    }
    for (const [key, outcome] of this.results) {
      const [page, check] = key.split('|');
      if (outcome === 'skipped') continue;
      status.pages[page] = { ...status.pages[page], [check]: outcome };
    }
    const sorted = Object.fromEntries(
      Object.entries(status.pages).sort(([a], [b]) => a.localeCompare(b)),
    );
    writeFileSync(file, JSON.stringify({ pages: sorted }, null, 2) + '\n');
  }
}
