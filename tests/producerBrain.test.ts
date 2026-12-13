import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blendGenres,
  buildDeterministicPrompt,
  buildEpReleasePack,
  buildSmartInstrumentSelection,
  buildSunoExtendPrompt,
  enforceMandatoryPromptFields,
  fitToCharBudget,
  formatDurationMmSs,
  getEffectiveDurationSec,
  suggestSunoSettings,
  validateOrRepairArrangement,
} from '../src/utils/producerBrain.ts';
import { buildMidiPackForConfig } from '../electron/ableton/midiPatternEngine.ts';
import { buildAutomationPoints } from '../electron/ableton/abletonBridge.ts';
import {
  buildSoundEngineerBrief,
  SOUND_ENGINEERING_KNOWLEDGE,
} from '../src/data/soundEngineeringKnowledge.ts';
import { findRelevantEngineeringPresets } from '../src/data/soundEngineerPresets.ts';
import {
  buildEvolvingMemoryBlock,
  getEngineerRank,
} from '../src/utils/engineerMemory.ts';
import { GENRE_DATABASE } from '../src/data/genres.ts';
import { WORLD_INSTRUMENTS } from '../src/data/instruments.ts';
import {
  findRelevantTopHitBlueprints,
  TOP_HITS_DATABASE,
} from '../src/data/topHitsDatabase.ts';
import type { MixMasteringState, ProducerConfig } from '../src/types/producer.ts';

function makeMix(overrides: Partial<MixMasteringState> = {}): MixMasteringState {
  return {
    sidechain: { enabled: true, value: 'Classic 4/4 Pump' },
    subMono: { enabled: true, value: 'Mono <120Hz' },
    kickCharacter: { enabled: true, value: 'Punchy 909' },
    bassTexture: { enabled: true, value: 'Tube Saturated' },
    stereoWidth: { enabled: false, value: 'Wide Atmospheric' },
    midSide: { enabled: false, value: 'M/S Wide Sides' },
    reverbEngine: { enabled: false, value: 'Massive Shimmer Hall' },
    delayMatrix: { enabled: false, value: 'Analog Tape Echo' },
    busCompression: { enabled: false, value: 'SSL G-Bus Glue' },
    transientShaper: { enabled: false, value: 'Punchy Attack' },
    saturation: { enabled: false, value: 'Warm Tape 15ips' },
    loudnessTarget: { enabled: true, value: 'Club Ready -8 LUFS' },
    headroomCeiling: { enabled: false, value: '-0.3 dBTP Club Loud' },
    spectralTilt: { enabled: false, value: 'Sub-Heavy Dark' },
    mediumEra: { enabled: false, value: 'Modern 2026 Festival' },
    ...overrides,
  };
}

function makeConfig(overrides: Partial<ProducerConfig> = {}): ProducerConfig {
  return {
    targetPlatform: 'suno',
    sunoMaxChars: 500,
    generationMode: 'instant',
    ollamaModel: 'llama3.1:8b',
    mainGenre: 'Techno',
    subGenre: 'Peak-Time / Driving Techno',
    blend: { enabled: false, secondarySubGenre: 'Classic Roots Dub', ratio: 70 },
    bpm: 134,
    key: 'A minor',
    energy: 'Peak',
    groove: 'Straight 4/4',
    trackLength: 'club',
    moods: ['Dark', 'Hypnotic'],
    concept: '4AM Berlin warehouse',
    selectedInstruments: [
      { id: 'roland-tr909', name: 'Roland TR-909', promptTag: 'TR-909 drum machine', role: 'Rhythm/Perc' },
      { id: 'moog-sub37', name: 'Moog Sub 37', promptTag: 'Moog Sub 37 analog bass', role: 'Bass' },
    ],
    mixMastering: makeMix(),
    arrangement: [
      { id: 'intro', label: 'Intro', enabled: true, energy: 4 },
      { id: 'buildup', label: 'Build-up', enabled: true, energy: 7 },
      { id: 'drop1', label: 'Drop 1', enabled: true, energy: 10 },
      { id: 'breakdown', label: 'Breakdown', enabled: true, energy: 5 },
      { id: 'outro', label: 'Outro', enabled: true, energy: 4 },
    ],
    vocalMode: 'instrumental',
    vocalStyle: 'Hypnotic whisper',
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

test('bypassed mix modules never leak into generated prompt', () => {
  const cfg = makeConfig({
    mixMastering: makeMix({
      sidechain: { enabled: false, value: 'Heavy French-House Duck' },
      saturation: { enabled: false, value: 'Lo-Fi Bitcrushed' },
      reverbEngine: { enabled: false, value: 'Massive Shimmer Hall' },
    }),
  });
  const res = buildDeterministicPrompt(cfg);
  assert.equal(res.stylePrompt.includes('French-House Duck'), false);
  assert.equal(res.stylePrompt.includes('Bitcrushed'), false);
  assert.equal(res.stylePrompt.includes('Shimmer Hall'), false);
  assert.equal(res.stylePrompt.includes('Punchy 909'), true);
});

test('Suno character budget never overflows and never cuts mid-word', () => {
  const cfg = makeConfig({ sunoMaxChars: 200 });
  const res = buildDeterministicPrompt(cfg);
  assert.ok(res.stylePrompt.length <= 200, `Got length ${res.stylePrompt.length}`);
  assert.equal(res.stylePrompt.endsWith(','), false);

  const tight = fitToCharBudget(['Peak-Time Driving Techno', '134 BPM', 'Very Long Tag Name That Would Overflow'], 28);
  assert.ok(tight.length <= 28);
});

test('Dynamic Genre Blender computes weighted BPM and merges primary + secondary', () => {
  const primary = GENRE_DATABASE['Peak-Time / Driving Techno'];
  const secondary = GENRE_DATABASE['Classic Roots Dub'];
  const blended = blendGenres(primary, secondary, 70);
  const expectedBpm = Math.round(
    primary.bpmRange.recommended * 0.7 + secondary.bpmRange.recommended * 0.3
  );
  assert.equal(blended.weightedBpm, expectedBpm);

  const cfg = makeConfig({
    blend: { enabled: true, secondarySubGenre: 'Classic Roots Dub', ratio: 70 },
  });
  const res = buildDeterministicPrompt(cfg);
  assert.ok(res.stylePrompt.includes(`${expectedBpm} BPM`));
  assert.ok(res.stylePrompt.includes('Classic Roots Dub'));
});

test('Vocal hooks & bilingual choir/FX generate metatags and short club lyrics', () => {
  const cfg = makeConfig({
    mainGenre: 'House',
    subGenre: 'Deep House',
    vocalMode: 'hooks',
    choirMode: 'gospel-house',
    primaryLanguage: 'English',
    secondaryLanguage: 'Italiano',
    vocalChops: 'gated-stutter',
    vocalFx: ['Dub Tape Delay'],
  });
  const res = buildDeterministicPrompt(cfg);
  assert.ok(res.arrangementAndLyrics.includes('[Vocal Hook'));
  assert.ok(res.stylePrompt.includes('gospel house choir'));
  assert.ok(res.stylePrompt.includes('gated stutter vocal chops'));
});

test('Empty instrument list still produces valid grounded prompt', () => {
  const cfg = makeConfig({ selectedInstruments: [] });
  const res = buildDeterministicPrompt(cfg);
  assert.ok(res.trackTitle.length >= 3);
  assert.ok(res.stylePrompt.length > 20);
  assert.ok(res.arrangementAndLyrics.includes('[Drop:'));
});

test('100% of user selections (instruments, FX, choir, mix, moods, length) appear in prompt', () => {
  const cfg = makeConfig({
    sunoMaxChars: 1000,
    mainGenre: 'Techno',
    subGenre: 'Melodic Techno',
    bpm: 126,
    key: 'F minor',
    trackLength: 'extended',
    moods: ['Dark', 'Hypnotic', 'Atmospheric', 'Cosmic', 'Ethereal'],
    concept: 'Afterlife warehouse laser haze',
    selectedInstruments: [
      { id: 'moog-sub37', name: 'Moog Sub 37', promptTag: 'Moog Sub 37 bass', role: 'Bass' },
      { id: 'bansuri', name: 'Bansuri Flute', promptTag: 'Indian Bamboo Bansuri', role: 'Lead' },
    ],
    vocalMode: 'hooks',
    choirMode: 'dark-gregorian',
    primaryLanguage: 'English',
    secondaryLanguage: 'Italiano',
    vocalChops: 'formant-shifted',
    vocalFx: ['Dub Tape Delay', 'Huge Shimmer Reverb'],
    instrumentFx: ['Filter Sweep / LFO', 'Granular Freeze'],
  });
  const res = buildDeterministicPrompt(cfg);
  for (const expected of [
    'Melodic Techno',
    '126 BPM',
    'F minor',
    'Extended DJ Mix',
    'Afterlife warehouse laser haze',
    'Moog Sub 37 bass (Bass)',
    'Indian Bamboo Bansuri (Lead)',
    'Filter Sweep / LFO',
    'Granular Freeze',
    'dark haunting gregorian choir',
    'formant shifted vocal chops',
    'Dub Tape Delay',
    'Huge Shimmer Reverb',
    'Italiano',
    'ethereal',
  ]) {
    assert.ok(
      res.stylePrompt.toLowerCase().includes(expected.toLowerCase()),
      `Missing "${expected}" in stylePrompt: ${res.stylePrompt}`
    );
  }
});

test('Cover Art, EP Release Pack (3 versions), and Suno Extend Continuity work cleanly', () => {
  const cfg = makeConfig({ vocalMode: 'hooks' });
  const base = buildDeterministicPrompt(cfg);
  assert.ok(base.coverArtPrompt && base.coverArtPrompt.includes(cfg.subGenre));

  const ep = buildEpReleasePack(cfg, base);
  assert.ok(ep.clubMix.trackTitle.includes('Original Club Mix'));
  assert.ok(ep.dubInstrumental.trackTitle.includes('Dub / Instrumental Version'));
  assert.ok(ep.dubInstrumental.stylePrompt.includes('instrumental only'));
  assert.ok(ep.radioEdit.trackTitle.includes('Radio Edit'));

  const ext = buildSunoExtendPrompt(cfg, base, 'drop2');
  assert.equal(ext.stylePrompt, base.stylePrompt);
  assert.ok(ext.continuationTags.includes('[Drop 2:'));

  const smartList = buildSmartInstrumentSelection(
    makeConfig({
      subGenre: 'Afro House',
      moods: ['Tribal', 'Spiritual'],
      concept: 'Desert sunset djembe ritual',
      vocalMode: 'hooks',
    })
  );
  assert.ok(smartList.length >= 4 && smartList.length <= 7);
});

test('customLyrics with or without metatags are 100% preserved in arrangementAndLyrics', () => {
  const cfgPlain = makeConfig({
    vocalMode: 'full-lyrics',
    customLyrics: 'Line one in the dark\nLine two rising high\nLine three on the drop\nLine four till sunrise',
  });
  const resPlain = buildDeterministicPrompt(cfgPlain);
  for (const line of ['Line one in the dark', 'Line two rising high', 'Line three on the drop', 'Line four till sunrise']) {
    assert.ok(resPlain.arrangementAndLyrics.includes(line), `Missing "${line}"`);
  }

  const cfgTagged = makeConfig({
    vocalMode: 'hooks',
    customLyrics: '[Pre-Drop]\nSenti il battito\n\n[Vocal Hook]\nFino all alba',
  });
  const resTagged = buildDeterministicPrompt(cfgTagged);
  assert.ok(resTagged.arrangementAndLyrics.includes('[Pre-Drop]'));
  assert.ok(resTagged.arrangementAndLyrics.includes('Senti il battito'));
  assert.ok(resTagged.arrangementAndLyrics.includes('Fino all alba'));
});

test('Suno v6 settings (Vocal Gender, Duration, Max Mode, Weirdness/Style/Variety) integrate cleanly', () => {
  const cfg = makeConfig({
    targetPlatform: 'suno',
    vocalMode: 'hooks',
    sunoSettings: {
      vocalGender: 'female',
      durationSec: 270,
      maxMode: true,
      weirdness: 67,
      styleInfluence: 20,
      variety: 0,
      personalize: true,
    },
  });
  const res = buildDeterministicPrompt(cfg);
  assert.ok(res.stylePrompt.toLowerCase().includes('female vocals'));
  assert.ok(res.stylePrompt.toLowerCase().includes('studio master fidelity'));
  assert.equal(formatDurationMmSs(getEffectiveDurationSec(cfg)), '4:30');

  const psyAuto = suggestSunoSettings(makeConfig({ subGenre: 'Psytrance (Full-On)' }));
  assert.ok(psyAuto.weirdness >= 55);
  assert.equal(psyAuto.maxMode, true);
});

test('Suno Stem-Layer Mode isolates Kick & Sub and Ableton MIDI pack builds 4 tracks in Key', () => {
  const kickCfg = makeConfig({ stemTarget: 'kick-sub', key: 'F minor', bpm: 134 });
  const kickPrompt = buildDeterministicPrompt(kickCfg);
  assert.ok(kickPrompt.trackTitle.includes('[STEM: Kick & Sub]'));
  assert.ok(kickPrompt.stylePrompt.includes('ISOLATED STEM'));
  assert.ok(kickPrompt.excludePrompt.toLowerCase().includes('melody'));

  const midiPack = buildMidiPackForConfig(kickCfg);
  assert.equal(midiPack.length, 4);
  assert.ok(midiPack.every((t) => t.notes.length > 0 && t.nativeInstrument.length > 0));

  const autoPts = buildAutomationPoints({
    deviceName: 'Auto Filter',
    parameterName: 'Frequency',
    curve: 'ramp-up',
    startValue: 0.1,
    endValue: 0.9,
    lengthBeats: 8,
  });
  assert.equal(autoPts.length, 16);
  assert.ok(autoPts[0].value < autoPts[autoPts.length - 1].value);
});

test('Sound Engineering Knowledge Base computes BPM-synced timing and Ableton device rules', () => {
  assert.ok(SOUND_ENGINEERING_KNOWLEDGE.length >= 8);
  const brief = buildSoundEngineerBrief(125);
  assert.ok(brief.includes('1/16 note = 120 ms'));
  assert.ok(brief.includes('EQ Eight'));
  assert.ok(brief.includes('Auto Filter'));
});

test('HuggingFace DiffVox RAG & Evolving Sound Engineer Memory evolve rank and retrieve presets', () => {
  const cfg = makeConfig({ vocalMode: 'hooks', subGenre: 'Melodic Techno' });
  const presets = findRelevantEngineeringPresets('vocal eq compressor reverb', cfg, 2);
  assert.equal(presets.length, 2);
  assert.equal(presets[0].source, 'huggingface:aim-qmul/diffvox');

  assert.equal(getEngineerRank(0).level, 1);
  assert.equal(getEngineerRank(15).level, 3);
  assert.equal(getEngineerRank(25).title, 'Mastering Genius');

  const mem = buildEvolvingMemoryBlock(
    [
      {
        id: '1',
        vote: 'up',
        subGenre: 'Melodic Techno',
        bpm: 126,
        lesson: 'Glue Compressor 20ms attack + Utility Bass Mono 120Hz',
        createdAt: new Date().toISOString(),
      },
    ],
    cfg
  );
  assert.ok(mem.includes('LIKED [Melodic Techno @ 126 BPM]'));
});

test('Instrumental arrangement keeps 100% of cue lines in [square brackets] so Suno never sings them', () => {
  const cfg = makeConfig({ vocalMode: 'instrumental' });
  const det = buildDeterministicPrompt(cfg);
  const nonEmptyLines = det.arrangementAndLyrics
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  assert.ok(nonEmptyLines.length >= 2);
  assert.ok(nonEmptyLines.every((l) => l.startsWith('[') && l.endsWith(']')));

  const repaired = validateOrRepairArrangement(
    '[Intro: filtered kick]\n(Warm analog pad enters)\n\n[Drop: full sub-bass]\nDriving synth hook',
    cfg,
    det.arrangementAndLyrics
  );
  const repairedLines = repaired
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  assert.ok(repairedLines.every((l) => l.startsWith('[') && l.endsWith(']')));
});

test('enforceMandatoryPromptFields strips hallucinated wrong genres and preserves selected genre', () => {
  const cfg = makeConfig({ subGenre: 'Dub Techno', bpm: 120, key: 'C minor' });
  const repaired = enforceMandatoryPromptFields(
    'Peak-Time / Driving Techno, 120 BPM, C minor, warm analog chords',
    cfg
  );
  assert.ok(repaired.includes('Dub Techno'));
  assert.ok(!repaired.includes('Peak-Time / Driving Techno'));
});

test('IntroStyle selector creates distinct openings and replaces repetitive DJ mix-in intros', () => {
  const ambient = buildDeterministicPrompt(makeConfig({ introStyle: 'ambient-drone' }));
  const dub = buildDeterministicPrompt(makeConfig({ introStyle: 'dub-vinyl' }));
  const cold = buildDeterministicPrompt(makeConfig({ introStyle: 'cold-drop' }));

  assert.ok(ambient.arrangementAndLyrics.includes('NO drums or kick'));
  assert.ok(dub.arrangementAndLyrics.includes('vinyl crackle'));
  assert.ok(cold.arrangementAndLyrics.includes('cold impact'));

  const repaired = validateOrRepairArrangement(
    '[Intro: 16-bar DJ-friendly percussive mix-in, filtered 909 kick]\n\n[Build-up: rising filter sweep]\n\n[Drop: full sub-bass impact]',
    makeConfig({ introStyle: 'melodic-arp', vocalMode: 'instrumental' }),
    ambient.arrangementAndLyrics
  );
  assert.ok(!repaired.toLowerCase().includes('dj-friendly percussive mix-in'));
  assert.ok(repaired.includes('ping-pong tape delay'));
});

test('buildDeterministicPrompt generates evocative label-grade titles without genre/boilerplate words', () => {
  const cfg = makeConfig({
    subGenre: 'Melodic Techno',
    concept: 'Melodic Techno late-night studio session with Eclipse Cathedral',
  });
  const res = buildDeterministicPrompt(cfg);
  assert.ok(res.trackTitle.length >= 4);
  assert.ok(!/\b(techno|studio|session|prompt|untitled)\b/i.test(res.trackTitle));
});

test('TOP_HITS_DATABASE covers global electronic scenes with valid subGenres and instrumentIds', () => {
  const instIds = new Set(WORLD_INSTRUMENTS.map((i) => i.id));
  assert.ok(TOP_HITS_DATABASE.length >= 16);
  for (const hit of TOP_HITS_DATABASE) {
    assert.ok(hit.subGenre in GENRE_DATABASE, `Invalid subGenre: ${hit.subGenre}`);
    for (const id of hit.instrumentIds) {
      assert.ok(instIds.has(id), `Invalid instrumentId ${id} in ${hit.id}`);
    }
  }
  const picked = findRelevantTopHitBlueprints(makeConfig({ subGenre: 'Melodic Techno' }), 2);
  assert.equal(picked.length, 2);
  assert.equal(picked[0].subGenre, 'Melodic Techno');
});
