import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckErrors } from './check-identity.mjs';

test('a deck that loads from another server or names a missing file is found', () => {
  const has = (path) => path.endsWith('deck.css');
  assert.deepEqual(deckErrors('<link href="./deck.css"><a href="#x">x</a>', '/d', has), []);
  assert.match(
    deckErrors('<script src="https://unpkg.com/react"></script>', '/d', has)[0],
    /outside/,
  );
  assert.match(deckErrors('<img src="img/none.png">', '/d', has)[0], /does not exist/);
  assert.match(
    deckErrors('<i style="background:url(https://x.y/z.png)"></i>', '/d', has)[0],
    /outside/,
  );
});
