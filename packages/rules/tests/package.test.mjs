import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', dist), 'utf8'));

test('the index lists every chapter in order, and each file exists', () => {
  assert.equal(index.chapters.length, 18);
  index.chapters.forEach((chapter, i) => {
    assert.equal(chapter.number, i + 1);
    assert.ok(existsSync(new URL(chapter.file, dist)), chapter.file);
  });
});

test('the start page and the skill are shipped', () => {
  assert.ok(existsSync(new URL(index.start, dist)));
  assert.match(readFileSync(new URL(index.skill, dist), 'utf8'), /name: lun-design/);
});
