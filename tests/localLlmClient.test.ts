import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalLlmClient, extractJsonFromLlmText } from '../electron/ollama/localLlmClient.ts';
import type { ProducerConfig } from '../src/types/producer.ts';
import { DEFAULT_MIX_STATE } from '../src/data/mixMastering.ts';

function sampleConfig(overrides: Partial<ProducerConfig> = {}): ProducerConfig {
  return {
    targetPlatform: 'suno',
    sunoMaxChars: 500,
    generationMode: 'ollama',
    ollamaModel: 'llama3.1:8b',
    mainGenre: 'Techno',
    subGenre: 'Peak-Time / Driving Techno',
    blend: { enabled: false, secondarySubGenre: 'Dub Techno', ratio: 70 },
    bpm: 134,
    key: 'A minor',
    energy: 'Peak',
    groove: 'Straight 4/4',
    trackLength: 'club',
    moods: ['Dark', 'Hypnotic'],
    concept: 'Warehouse pressure',
    selectedInstruments: [
      { id: 'roland-tr909', name: 'Roland TR-909', promptTag: 'TR-909 drum machine', role: 'Rhythm/Perc' },
    ],
    mixMastering: DEFAULT_MIX_STATE,
    arrangement: [
      { id: 'intro', label: 'Intro', enabled: true, energy: 4 },
      { id: 'drop1', label: 'Drop 1', enabled: true, energy: 10 },
      { id: 'outro', label: 'Outro', enabled: true, energy: 4 },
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

test('extractJsonFromLlmText parses fenced JSON and raw JSON', () => {
  const fenced = 'Here is the result:\n```json\n{"stylePrompt":"Peak Techno, 134 BPM"}\n```';
  const parsed = extractJsonFromLlmText(fenced);
  assert.equal(parsed?.stylePrompt, 'Peak Techno, 134 BPM');
});

test('LocalLlmClient parses valid Ollama chat response', async () => {
  const mockFetch = (async () =>
    new Response(
      JSON.stringify({
        message: {
          content: JSON.stringify({
            stylePrompt: 'Peak-Time Driving Techno, 134 BPM, A minor, Punchy 909',
            arrangementAndLyrics: '[Intro: 16-bar DJ mix-in]\n[Drop: full 909 kick & sub]',
            excludePrompt: 'vocals, acoustic guitar',
            producerNotes: ['Locked sub-bass mono below 120Hz'],
          }),
        },
      }),
      { status: 200 }
    )) as unknown as typeof fetch;

  const client = new LocalLlmClient('http://127.0.0.1:11434', mockFetch);
  const res = await client.generatePrompt(sampleConfig());
  assert.equal(res.engineUsed, 'ollama');
  assert.equal(res.modelName, 'llama3.1:8b');
  assert.ok(res.stylePrompt.includes('Peak-Time Driving Techno'));
});

test('LocalLlmClient falls back cleanly on malformed JSON or network error', async () => {
  const malformedFetch = (async () =>
    new Response(JSON.stringify({ message: { content: 'not json at all' } }), {
      status: 200,
    })) as unknown as typeof fetch;

  const client1 = new LocalLlmClient('http://127.0.0.1:11434', malformedFetch);
  const res1 = await client1.generatePrompt(sampleConfig());
  assert.equal(res1.engineUsed, 'deterministic');
  assert.ok(res1.stylePrompt.length > 10);

  const errorFetch = (async () => {
    throw new Error('ECONNREFUSED');
  }) as unknown as typeof fetch;

  const client2 = new LocalLlmClient('http://127.0.0.1:11434', errorFetch);
  const res2 = await client2.generatePrompt(sampleConfig());
  assert.equal(res2.engineUsed, 'deterministic');
  assert.ok(res2.arrangementAndLyrics.includes('[Drop:'));
});

test('LocalLlmClient restores omitted genre/BPM/key/length and repairs echoed arrangement array', async () => {
  const incompleteFetch = (async () =>
    new Response(
      JSON.stringify({
        message: {
          content: JSON.stringify({
            stylePrompt: 'Moog Sub 37 plinky arpeggios, Prophet-6 detuned lead stabs, 909 kick',
            arrangementAndLyrics:
              '[Intro: [energy 4/10], Build-up: [energy 7/10], Drop 1: [energy 10/10], Outro: [energy 4/10]]',
            excludePrompt: 'acoustic guitar',
            producerNotes: ['Tight low-end'],
          }),
        },
      }),
      { status: 200 }
    )) as unknown as typeof fetch;

  const client = new LocalLlmClient('http://127.0.0.1:11434', incompleteFetch);
  const res = await client.generatePrompt(
    sampleConfig({
      mainGenre: 'Techno',
      subGenre: 'Melodic Techno',
      bpm: 126,
      key: 'F minor',
      trackLength: 'club',
      sunoMaxChars: 1000,
    })
  );

  assert.ok(res.stylePrompt.includes('Melodic Techno'));
  assert.ok(res.stylePrompt.includes('126 BPM'));
  assert.ok(res.stylePrompt.includes('F minor'));
  assert.ok(res.stylePrompt.includes('5:30 Club Mix'));
  assert.equal(res.arrangementAndLyrics.includes('[energy 4/10]'), false);
  assert.ok(res.arrangementAndLyrics.includes('[Intro:'));
  assert.ok(res.arrangementAndLyrics.includes('[Drop:'));
});

test('LocalLlmClient.generateConceptSparks returns 3 AI choices or clean fallback', async () => {
  const sparkFetch = (async () =>
    new Response(
      JSON.stringify({
        message: {
          content: JSON.stringify({
            sparks: [
              { title: 'Neon Vault', concept: 'Dark warehouse strobe pulse', vibeTag: 'Dark' },
              { title: 'Sub Horizon', concept: 'Deep rolling bass journey', vibeTag: 'Hypnotic' },
              { title: 'Acid Rain', concept: 'Wet concrete 303 resonance', vibeTag: 'Acidic' },
            ],
          }),
        },
      }),
      { status: 200 }
    )) as unknown as typeof fetch;

  const client = new LocalLlmClient('http://127.0.0.1:11434', sparkFetch);
  const sparks = await client.generateConceptSparks(sampleConfig());
  assert.equal(sparks.length, 3);
  assert.equal(sparks[0].title, 'Neon Vault');
});

test('LocalLlmClient.generateLyricSparks returns 3 AI lyric choices', async () => {
  const lyricFetch = (async () =>
    new Response(
      JSON.stringify({
        message: {
          content: JSON.stringify({
            options: [
              { title: 'Hook 1', styleTag: 'English', lyrics: '[Vocal Hook]\nRise in the dark' },
              { title: 'Hook 2', styleTag: 'Bilingual', lyrics: '[Chant]\nOltre la notte' },
              { title: 'Hook 3', styleTag: 'Ethereal', lyrics: '[Breakdown]\nLight above' },
            ],
          }),
        },
      }),
      { status: 200 }
    )) as unknown as typeof fetch;

  const client = new LocalLlmClient('http://127.0.0.1:11434', lyricFetch);
  const options = await client.generateLyricSparks(sampleConfig({ vocalMode: 'hooks' }));
  assert.equal(options.length, 3);
  assert.equal(options[0].title, 'Hook 1');
});

test('LocalLlmClient.chatWithProducer answers greetings naturally without Ableton plans', async () => {
  const mockFetch = (async () =>
    new Response(
      JSON.stringify({
        message: { content: 'Ciao! Su quale traccia lavoriamo oggi in studio?' },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as unknown as typeof fetch;

  const client = new LocalLlmClient('http://127.0.0.1:11434', mockFetch);
  const res = await client.chatWithProducer(
    [{ role: 'user', content: 'ciao' }],
    sampleConfig(),
    true
  );
  assert.ok(res.reply.includes('Ciao'));
  assert.equal(res.abletonTracks, undefined);
  assert.equal(res.rackPatch, undefined);
  assert.equal(res.generatePrompt, undefined);
});

test('LocalLlmClient.chatWithProducer autonomously configures Rack and asks confirmation before generating', async () => {
  const mockFetch = (async () =>
    new Response(
      JSON.stringify({
        message: {
          content: JSON.stringify({
            reply: 'Ho configurato tutto in Melodic Techno.',
            rackPatch: {
              subGenre: 'Melodic Techno',
              concept: 'Neon rain echoing across an empty warehouse',
            },
            generatePrompt: true,
          }),
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as unknown as typeof fetch;

  const client = new LocalLlmClient('http://127.0.0.1:11434', mockFetch);
  const res = await client.chatWithProducer(
    [{ role: 'user', content: 'Generami un prompt Melodic Techno pronto per Suno' }],
    sampleConfig(),
    false
  );
  assert.equal(res.generatePrompt, false);
  assert.equal(res.awaitingConfirmation, true);
  assert.equal(res.rackPatch?.subGenre, 'Melodic Techno');
  assert.ok((res.rackPatch?.selectedInstruments?.length ?? 0) >= 3);
  assert.ok((res.rackPatch?.moods?.length ?? 0) >= 2);
  assert.ok(res.rackPatch?.concept?.includes('Neon rain'));

  const confirmRes = await client.chatWithProducer(
    [{ role: 'user', content: 'Conferma, genera' }],
    sampleConfig(),
    false
  );
  assert.equal(confirmRes.generatePrompt, true);
});
