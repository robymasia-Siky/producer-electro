import test from 'node:test';
import assert from 'node:assert/strict';
import { getCamelotLabel, getCompatibleCamelotCodes } from '../src/utils/camelot.ts';
import { analyzeMixClashes } from '../src/utils/mixAdvisor.ts';
import { DEFAULT_MIX_STATE } from '../src/data/mixMastering.ts';
import type { ProducerConfig } from '../src/types/producer.ts';

function baseConfig(overrides: Partial<ProducerConfig> = {}): ProducerConfig {
  return {
    targetPlatform: 'suno',
    sunoMaxChars: 1000,
    generationMode: 'ollama',
    ollamaModel: 'producer-ai:latest',
    mainGenre: 'Techno',
    subGenre: 'Melodic Techno',
    blend: { enabled: false, secondarySubGenre: 'Dub Techno', ratio: 70 },
    bpm: 125,
    key: 'A minor',
    energy: 'High',
    groove: 'Straight 4/4',
    trackLength: 'club',
    moods: ['Dark'],
    concept: 'Warehouse',
    selectedInstruments: [],
    mixMastering: structuredClone(DEFAULT_MIX_STATE),
    arrangement: [],
    vocalMode: 'instrumental',
    vocalStyle: '',
    choirMode: 'none',
    primaryLanguage: 'English',
    secondaryLanguage: 'None',
    vocalChops: 'none',
    vocalFx: [],
    instrumentFx: [],
    customLyrics: '',
    excludeStyles: '',
    ...overrides,
  };
}

test('Camelot Wheel maps keys and computes harmonic compatible codes', () => {
  assert.equal(getCamelotLabel('A minor'), 'A minor · 8A');
  assert.equal(getCamelotLabel('F minor'), 'F minor · 4A');
  const compat = getCompatibleCamelotCodes('A minor');
  assert.deepEqual(compat, ['8A', '7A', '9A', '8B']);
});

test('Mix Advisor detects multi-bass wide sub clash and missing sidechain', () => {
  const cfg = baseConfig({
    selectedInstruments: [
      { id: 'b1', name: 'Sub', promptTag: 'sub', role: 'Bass' },
      { id: 'b2', name: 'Reese', promptTag: 'reese', role: 'Bass' },
    ],
    mixMastering: {
      ...DEFAULT_MIX_STATE,
      subMono: { enabled: false, value: 'Mono <120Hz' },
      sidechain: { enabled: false, value: 'Classic 4/4 Pump' },
      kickCharacter: { enabled: true, value: 'Punchy 909' },
      bassTexture: { enabled: true, value: 'Tube Saturated' },
    },
  });
  const advice = analyzeMixClashes(cfg);
  assert.ok(advice.some((a) => a.id === 'multi-bass-wide-sub'));
  assert.ok(advice.some((a) => a.id === 'no-sidechain'));
});
