import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NOW_LIMIT, linkErrors, nowLines, slug } from './check-docs.mjs';

test('counts the non-empty lines of ## Now and stops at the next heading', () => {
  const plan = (n) =>
    `# Plan\n\n## Now\n\n${Array.from({ length: n }, (_, i) => `- line ${i}`).join('\n')}\n\n## Next\n\n- later\n`;
  assert.equal(nowLines(plan(NOW_LIMIT)), NOW_LIMIT);
  assert.equal(nowLines(plan(NOW_LIMIT + 1)), NOW_LIMIT + 1);
  assert.equal(nowLines('# Plan\n\n## Next\n- x\n'), 0);
});

test('validates headings and catches a broken document link', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lun-docs-'));
  try {
    const path = join(dir, 'sample.md');
    writeFileSync(path, '# Hello World\n[ok](#hello-world)\n[broken](missing.md)\n');
    assert.equal(slug('Hello World'), 'hello-world');
    assert.match(linkErrors([path]).join('\n'), /missing target/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('rejects broken reference links and ignores headings inside code fences', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lun-docs-'));
  try {
    const path = join(dir, 'sample.md');
    writeFileSync(
      path,
      '[missing][ref]\n[ref]: missing.md#no-anchor\n[code-only](#not-real)\n```md\n# Not Real\n```\n',
    );
    const errors = linkErrors([path]).join('\n');
    assert.match(errors, /missing target/);
    assert.match(errors, /missing anchor/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
