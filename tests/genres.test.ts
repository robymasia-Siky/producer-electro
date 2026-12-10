import test from 'node:test';
import assert from 'node:assert/strict';
import { GENRE_DATABASE, MAIN_GENRES } from '../src/data/genres.ts';

test('MAIN_GENRES contains the 5 core electronic music pillars', () => {
  assert.deepEqual(MAIN_GENRES, ['House', 'Techno', 'Dub', 'Trance', 'Fusion']);
});

test('GENRE_DATABASE covers all 47 subgenres with expected pillar counts', () => {
  const entries = Object.entries(GENRE_DATABASE);
  assert.equal(entries.length, 47);

  const counts = new Map<string, number>();
  for (const [key, spec] of entries) {
    assert.equal(spec.subGenre, key, `subGenre mismatch for ${key}`);
    counts.set(spec.mainGenre, (counts.get(spec.mainGenre) ?? 0) + 1);
  }

  assert.equal(counts.get('House'), 15);
  assert.equal(counts.get('Techno'), 10);
  assert.equal(counts.get('Dub'), 8);
  assert.equal(counts.get('Trance'), 10);
  assert.equal(counts.get('Fusion'), 4);
});

test('Every subgenre has valid BPM ranges, technical DNA fields, instruments, moods, and tips', () => {
  for (const [key, spec] of Object.entries(GENRE_DATABASE)) {
    assert.ok(
      spec.bpmRange.min <= spec.bpmRange.recommended &&
        spec.bpmRange.recommended <= spec.bpmRange.max,
      `Invalid BPM range for ${key}: ${JSON.stringify(spec.bpmRange)}`,
    );

    assert.ok(spec.description.trim().length > 0, `Empty description for ${key}`);
    assert.ok(spec.grooveSignature.trim().length > 0, `Empty grooveSignature for ${key}`);
    assert.ok(spec.kickBassRelation.trim().length > 0, `Empty kickBassRelation for ${key}`);
    assert.ok(spec.soundDesignDNA.trim().length > 0, `Empty soundDesignDNA for ${key}`);
    assert.ok(spec.mixProfile.trim().length > 0, `Empty mixProfile for ${key}`);

    assert.ok(
      spec.suggestedInstruments.length >= 4,
      `Expected at least 4 suggestedInstruments for ${key}, got ${spec.suggestedInstruments.length}`,
    );
    for (const id of spec.suggestedInstruments) {
      assert.match(id, /^[a-z0-9-]+$/, `Instrument ID "${id}" in ${key} must be lowercase kebab-case`);
    }

    assert.ok(
      spec.suggestedMoods.length >= 3 && spec.suggestedMoods.length <= 5,
      `Expected 3-5 suggestedMoods for ${key}, got ${spec.suggestedMoods.length}`,
    );

    assert.ok(
      spec.producerTips.length >= 3 && spec.producerTips.length <= 4,
      `Expected 3-4 producerTips for ${key}, got ${spec.producerTips.length}`,
    );
  }
});
