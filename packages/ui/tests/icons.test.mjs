import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const folder = new URL('../src/assets/tabler/', import.meta.url);
const provenance = JSON.parse(readFileSync(new URL('provenance.json', folder), 'utf8'));
const read = (name) => readFileSync(new URL(name, folder));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const outline = JSON.parse(read('outline.json').toString('utf8'));

test('the icon data and the licence match the hashes in provenance.json', () => {
  assert.equal(hash(read('LICENSE')), provenance.sha256.LICENSE);
  assert.equal(hash(read('outline.json')), provenance.sha256['outline.json']);
});

test('provenance.json pins the Tabler version, the outline style and the count', () => {
  assert.equal(provenance.package, '@tabler/icons');
  assert.match(provenance.version, /^\d+\.\d+\.\d+$/);
  assert.equal(provenance.style, 'outline');
  assert.equal(provenance.count, Object.keys(outline).length);
  assert.ok(provenance.count > 5000, 'the whole outline set is bundled');
});

test('the IconName type lists exactly the bundled icons', () => {
  const source = readFileSync(new URL('../src/icon-names.ts', import.meta.url), 'utf8');
  const names = [...source.matchAll(/\| '([a-z0-9-]+)'/g)].map((match) => match[1]);
  assert.deepEqual(names, Object.keys(outline));
  assert.match(source, new RegExp(`@tabler/icons ${provenance.version.replace(/\./g, '\\.')}`));
});

test('every icon has at least one path, and only the attributes LUN draws', () => {
  for (const [name, paths] of Object.entries(outline)) {
    assert.ok(paths.length > 0, name);
    for (const path of paths)
      if (typeof path !== 'string')
        assert.deepEqual(
          Object.keys(path).filter((key) => !['d', 'fill', 'stroke', 'opacity'].includes(key)),
          [],
          name,
        );
  }
});
