import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLD_PROMPT_DATABASE } from '../src/data/goldPromptDatabase.ts';
import {
  exportQLoRADatasetJsonl,
  findRelevantGoldExamples,
} from '../src/utils/learningEngine.ts';
import { DEFAULT_MIX_STATE } from '../src/data/mixMastering.ts';
import type { LearnedExample, ProducerConfig } from '../src/types/producer.ts';

function sampleConfig(overrides: Partial<ProducerConfig> = {}): ProducerConfig {
  return {
    targetPlatform: 'suno',
    sunoMaxChars: 1000,
    generationMode: 'ollama',
    ollamaModel: 'qwen2.5:7b',
    mainGenre: 'Techno',
    subGenre: 'Melodic Techno',
    blend: { enabled: false, secondarySubGenre: 'Dub Techno', ratio: 70 },
    bpm: 125,
    key: 'F minor',
    energy: 'Peak',
    groove: 'Straight 4/4',
    trackLength: 'club',
    moods: ['Dark', 'Hypnotic'],
    concept: 'Warehouse strobe',
    selectedInstruments: [],
    mixMastering: DEFAULT_MIX_STATE,
    arrangement: [
      { id: 'intro', label: 'Intro', enabled: true, energy: 4 },
      { id: 'drop1', label: 'Drop 1', enabled: true, energy: 10 },
    ],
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

test('GOLD_PROMPT_DATABASE covers Suno, Udio, Electronic, and Reggae/Dub', () => {
  assert.ok(GOLD_PROMPT_DATABASE.length >= 15);
  assert.ok(GOLD_PROMPT_DATABASE.some((e) => e.mainGenre === 'Reggae'));
  assert.ok(GOLD_PROMPT_DATABASE.some((e) => e.targetPlatform === 'udio'));
  assert.ok(GOLD_PROMPT_DATABASE.some((e) => e.targetPlatform === 'suno'));
});

test('findRelevantGoldExamples prioritizes matching subgenre and user-promoted examples', () => {
  const userGold: LearnedExample = {
    id: 'user-1',
    source: 'user',
    targetPlatform: 'suno',
    mainGenre: 'Techno',
    subGenre: 'Melodic Techno',
    bpm: 125,
    vocalMode: 'instrumental',
    stylePrompt: 'User Gold Melodic Techno 125 BPM',
    arrangementAndLyrics: '[Intro]\n[Drop]',
    excludePrompt: 'vocals',
    producerNotes: ['User approved'],
    createdAt: new Date().toISOString(),
  };

  const results = findRelevantGoldExamples(sampleConfig(), [userGold], 2);
  assert.equal(results.length, 2);
  assert.equal(results[0].id, 'user-1');
});

test('exportQLoRADatasetJsonl produces valid ChatML JSONL lines', () => {
  const jsonl = exportQLoRADatasetJsonl([]);
  const lines = jsonl.split('\n').filter(Boolean);
  assert.equal(lines.length, GOLD_PROMPT_DATABASE.length);
  const first = JSON.parse(lines[0]) as { messages: Array<{ role: string; content: string }> };
  assert.equal(first.messages.length, 3);
  assert.equal(first.messages[0].role, 'system');
  assert.equal(first.messages[1].role, 'user');
  assert.equal(first.messages[2].role, 'assistant');
});
