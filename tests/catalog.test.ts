import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { INSTRUMENT_CATEGORIES, WORLD_INSTRUMENTS } from '../src/data/instruments.ts';
import { DEFAULT_MIX_STATE, MIX_MODULE_META } from '../src/data/mixMastering.ts';
import { PRO_PRESETS } from '../src/data/presets.ts';
import type { MixMasteringState, SubGenre } from '../src/types/producer.ts';

const VALID_SUBGENRES: readonly SubGenre[] = [
  // House
  'Deep House',
  'Tech House',
  'Afro House',
  'Organic House',
  'Melodic House',
  'Progressive House',
  'Bass House',
  'Jackin House',
  'French / Nu-Disco House',
  'Minimal / Deep Tech',
  'Acid House',
  'Future House',
  'Tribal House',
  'Soulful / Vocal House',
  'Chicago / Classic House',
  // Techno
  'Peak-Time / Driving Techno',
  'Melodic Techno',
  'Minimal Techno',
  'Industrial Techno',
  'Hard Techno / Schranz',
  'Acid Techno',
  'Hypnotic / Raw Techno',
  'Dub Techno',
  'Detroit Techno',
  'Psy-Techno',
  // Dub
  'Classic Roots Dub',
  'Digital Dub / Stepper',
  'Ambient Dub',
  'Psy-Dub',
  'UK Bass / Dubwise',
  'Industrial Dub',
  'Space / Cosmic Dub',
  'Dub-Reggae Modern',
  // Trance
  'Uplifting Trance',
  'Progressive Trance',
  'Psytrance (Full-On)',
  'Progressive Psytrance',
  'Dark / Forest Psytrance',
  'Hi-Tech Psytrance',
  'Tech Trance',
  'Vocal Trance',
  'Acid Trance',
  'Goa Trance',
  // Fusion
  'Dub-House Fusion',
  'Afro-Melodic Techno',
  'Acid-Trance Crossover',
  'Breakbeat-Techno Hybrid',
];

describe('WORLD_INSTRUMENTS catalog', () => {
  it('defines all 10 categories and every category has instruments', () => {
    assert.equal(INSTRUMENT_CATEGORIES.length, 10);
    for (const category of INSTRUMENT_CATEGORIES) {
      const items = WORLD_INSTRUMENTS.filter((inst) => inst.category === category);
      assert.ok(items.length > 0, `Category "${category}" must have at least one instrument`);
    }
  });

  it('contains at least 240 distinct instruments with unique IDs', () => {
    assert.ok(
      WORLD_INSTRUMENTS.length >= 240,
      `Expected >= 240 instruments, got ${WORLD_INSTRUMENTS.length}`
    );

    const seenIds = new Set<string>();
    for (const inst of WORLD_INSTRUMENTS) {
      assert.ok(inst.id.trim().length > 0, 'Instrument id must not be empty');
      assert.ok(inst.name.trim().length > 0, `Instrument ${inst.id} name must not be empty`);
      assert.ok(inst.promptTag.trim().length > 0, `Instrument ${inst.id} promptTag must not be empty`);
      assert.ok(Array.isArray(inst.tags) && inst.tags.length > 0, `Instrument ${inst.id} must have tags`);
      assert.ok(!seenIds.has(inst.id), `Duplicate instrument id detected: ${inst.id}`);
      seenIds.add(inst.id);
    }
  });

  it('includes all required iconic studio and world instrument IDs', () => {
    const ids = new Set(WORLD_INSTRUMENTS.map((i) => i.id));
    const requiredIds = [
      'roland-tr909',
      'roland-tr808',
      'roland-tr707',
      'roland-tb303',
      'moog-minimoog',
      'moog-sub37',
      'juno-106',
      'jupiter-8',
      'prophet-5',
      'sh-101',
      'virus-ti',
      'supersaw-lead',
      'analog-sine-sub',
      'rolling-psy-bass',
      'reese-bass',
      'rhodes-mk1',
      'wurlitzer-200a',
      'hammond-b3',
      'korg-m1-piano',
      'grand-piano',
      'dub-skank-guitar',
      'sitar',
      'oud',
      'koto',
      'shamisen',
      'guzheng',
      'kalimba',
      'kora',
      'violin-solo',
      'cello-solo',
      'string-ensemble-legato',
      'erhu',
      'trumpet',
      'dub-horn-muted',
      'saxophone-tenor',
      'duduk',
      'shakuhachi',
      'bansuri',
      'didgeridoo',
      'bagpipes',
      'congas',
      'bongos',
      'tabla',
      'djembe',
      'darbuka',
      'taiko',
      'handpan',
      'steel-pan',
      'singing-bowls',
      'marimba',
      'vibraphone',
      'diva-house-vocal',
      'chopped-vocal-formants',
      'vocoder-voice',
      'ethereal-choir',
      'tape-delay-fx',
      'spring-reverb-fx',
      'vinyl-crackle',
      'dub-siren',
      'white-noise-riser',
    ];

    for (const reqId of requiredIds) {
      assert.ok(ids.has(reqId), `Missing required iconic instrument ID: ${reqId}`);
    }
  });
});

describe('Mix & Mastering metadata and defaults', () => {
  it('covers all 15 modules with valid default values', () => {
    const keys = Object.keys(DEFAULT_MIX_STATE) as (keyof MixMasteringState)[];
    assert.equal(keys.length, 15);

    for (const key of keys) {
      const meta = MIX_MODULE_META[key];
      assert.ok(meta, `Missing MIX_MODULE_META entry for ${key}`);
      assert.ok(meta.label.trim().length > 0);
      assert.ok(meta.description.trim().length > 0);
      assert.ok(meta.options.length > 0);
      assert.ok(
        (meta.options as readonly string[]).includes(DEFAULT_MIX_STATE[key].value),
        `Default value "${DEFAULT_MIX_STATE[key].value}" for ${key} is not in options`
      );
    }
  });
});

describe('PRO_PRESETS catalog', () => {
  it('contains at least 12 presets with valid subGenres and instrumentIds', () => {
    assert.ok(PRO_PRESETS.length >= 12, `Expected >= 12 presets, got ${PRO_PRESETS.length}`);

    const validInstrumentIds = new Set(WORLD_INSTRUMENTS.map((i) => i.id));
    const validSubGenreSet = new Set<string>(VALID_SUBGENRES);
    const seenPresetIds = new Set<string>();

    for (const preset of PRO_PRESETS) {
      assert.ok(!seenPresetIds.has(preset.id), `Duplicate preset id: ${preset.id}`);
      seenPresetIds.add(preset.id);

      assert.ok(
        validSubGenreSet.has(preset.subGenre),
        `Preset "${preset.id}" has invalid subGenre: "${preset.subGenre}"`
      );

      assert.ok(
        preset.instrumentIds.length > 0,
        `Preset "${preset.id}" must reference at least one instrument`
      );

      for (const instId of preset.instrumentIds) {
        assert.ok(
          validInstrumentIds.has(instId),
          `Preset "${preset.id}" references unknown instrumentId: "${instId}"`
        );
      }
    }
  });
});
