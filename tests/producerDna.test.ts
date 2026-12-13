import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCER_DNA_DATABASE,
  findProducerDnaByQuery,
} from '../src/data/producerDnaDatabase.ts';
import { GENRE_DATABASE } from '../src/data/genres.ts';
import { WORLD_INSTRUMENTS } from '../src/data/instruments.ts';

test('PRODUCER_DNA_DATABASE includes Ben Böhmer, Carl Cox, King Tubby, and >= 45 global artist signatures', () => {
  assert.ok(PRODUCER_DNA_DATABASE.length >= 45);
  assert.ok(findProducerDnaByQuery('Ben Böhmer'));
  assert.ok(findProducerDnaByQuery('ben boomer'));
  assert.ok(findProducerDnaByQuery('Carl Cox'));
  assert.ok(findProducerDnaByQuery('King Tubby'));
  assert.ok(findProducerDnaByQuery('Anyma'));
  assert.ok(findProducerDnaByQuery('Keinemusik'));
  assert.ok(findProducerDnaByQuery('Fred again'));
});

test('Every Producer DNA signature uses valid subGenre, valid instrumentIds, and zero artist names in sonicConcept', () => {
  const validInstruments = new Set(WORLD_INSTRUMENTS.map((i) => i.id));
  for (const sig of PRODUCER_DNA_DATABASE) {
    assert.ok(GENRE_DATABASE[sig.subGenre], `Invalid subGenre: ${sig.subGenre}`);
    assert.ok(sig.bpm >= 65 && sig.bpm <= 190);
    for (const id of sig.instrumentIds) {
      assert.ok(validInstruments.has(id), `Invalid instrumentId "${id}" in ${sig.id}`);
    }
    const lowerConcept = sig.sonicConcept.toLowerCase();
    for (const token of sig.artistName.toLowerCase().split(/[\s/]+/).filter((t) => t.length > 3)) {
      if (token === 'classic' || token === 'french' || token === 'touch') continue;
      const wordRx = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      assert.equal(
        wordRx.test(lowerConcept),
        false,
        `Artist token "${token}" leaked into sonicConcept for ${sig.artistName}`
      );
    }
  }
});
