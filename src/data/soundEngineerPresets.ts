import type { ProducerConfig } from '../types/producer.ts';

export interface EngineeringPreset {
  id: string;
  source:
    | 'huggingface:aim-qmul/diffvox'
    | 'huggingface:WithinUsAI/autotune_efx2'
    | 'studio-mastering';
  title: string;
  tags: string[];
  summary: string;
  abletonChain: Array<{
    device: string;
    settings: string;
  }>;
}

export const SOUND_ENGINEER_PRESETS: EngineeringPreset[] = [
  {
    id: 'diffvox-vocal-chain',
    source: 'huggingface:aim-qmul/diffvox',
    title: 'DiffVox Studio Vocal & Parallel FX Chain',
    tags: ['vocal', 'choir', 'hooks', 'full-lyrics', 'eq', 'compressor', 'delay', 'reverb'],
    summary:
      'Extracted from aim-qmul/diffvox: 6-band surgical EQ + gentle 2:1 compressor with 15ms lookahead + filtered Delay (8kHz LPF) & FDN Reverb send EQ.',
    abletonChain: [
      {
        device: 'EQ Eight',
        settings: 'HPF 200Hz, LowShelf 115Hz, Peak 800Hz (de-box), Peak 4kHz (presence), HighShelf 6kHz (air), LPF 17.5kHz',
      },
      {
        device: 'Compressor',
        settings: 'Ratio 2.0:1, Threshold -18 dB, Attack 50ms, Release 50ms, Lookahead 10-15ms',
      },
      {
        device: 'Echo',
        settings: '400ms / dotted-8th, Recursive LPF 8000Hz so echoes sit behind dry vocal',
      },
      {
        device: 'Reverb',
        settings: 'Return EQ: LowShelf cut 115Hz, Peak cut 800Hz, HighShelf 8kHz',
      },
    ],
  },
  {
    id: 'techno-kick-sub-pocket',
    source: 'studio-mastering',
    title: 'Club Kick & Sub-Bass Phase-Locked Pocket',
    tags: ['kick', 'sub', 'bass', 'techno', 'house', 'sidechain', 'mono', 'low-end'],
    summary:
      'Keeps club sub-bass mono below 120Hz, carves kick fundamental (52-60Hz) out of bass, and locks sidechain release to 1/16 note.',
    abletonChain: [
      {
        device: 'Utility',
        settings: 'Bass Mono ON @ 120Hz on Master & Sub track',
      },
      {
        device: 'EQ Eight',
        settings: 'HPF 28Hz (30dB/oct) on Sub; -3dB bell at kick fundamental (55Hz) on Bass',
      },
      {
        device: 'Compressor',
        settings: 'Sidechain from Kick: Ratio 4:1, Attack 0.5ms, Release = 1/16 note ms',
      },
      {
        device: 'Saturator',
        settings: 'Analog Clip +2.5dB drive on Bass harmonics for small-speaker translation',
      },
    ],
  },
  {
    id: 'dub-tape-spring-space',
    source: 'studio-mastering',
    title: 'Dub & Roots Spatial Throw Architecture',
    tags: ['dub', 'reggae', 'delay', 'echo', 'reverb', 'spring', 'automation'],
    summary:
      'Automates Echo Feedback and Reverb throws on snare/vocal hits while keeping delay/reverb returns high-passed > 250Hz.',
    abletonChain: [
      {
        device: 'Echo',
        settings: 'Dotted-8th tape mode, Wobble 15%, Feedback automated 35% -> 82% on throws',
      },
      {
        device: 'Reverb',
        settings: 'Input HPF 280Hz, Decay 2.8s, Dry/Wet automated on breakdown',
      },
      {
        device: 'EQ Eight',
        settings: 'Carve 250-350Hz on return bus to keep dub bassline crystal clear',
      },
    ],
  },
  {
    id: 'melodic-lead-pad-separation',
    source: 'studio-mastering',
    title: 'Melodic Techno / Trance Lead vs Pad Separation',
    tags: ['lead', 'arp', 'pad', 'melodic', 'trance', 'synth', 'automation', 'filter'],
    summary:
      'Separates wide atmospheric pads from center-focused arps/leads using M/S EQ and Auto Filter build-up sweeps.',
    abletonChain: [
      {
        device: 'Auto Filter',
        settings: 'LPF 24dB/oct, Resonance 28%, Frequency automated 220Hz -> 16kHz in Build-up',
      },
      {
        device: 'EQ Eight',
        settings: 'M/S Mode: HPF Sides < 140Hz on Pad, +2dB @ 3.2kHz Mid on Lead',
      },
      {
        device: 'Glue Compressor',
        settings: 'Attack 10ms, Release Auto, Ratio 2:1, 1.5dB GR for smooth synth bus glue',
      },
    ],
  },
  {
    id: 'master-bus-club-chain',
    source: 'studio-mastering',
    title: 'Master Bus Club (-7 LUFS) & Streaming (-11 LUFS)',
    tags: ['master', 'mastering', 'lufs', 'limiter', 'glue', 'saturation', 'headroom'],
    summary:
      '4-stage mastering chain preserving transient punch while hitting commercial club or streaming loudness cleanly.',
    abletonChain: [
      {
        device: 'Utility',
        settings: 'Pre-master gain trim to -6 dBFS headroom, Bass Mono < 110Hz',
      },
      {
        device: 'EQ Eight',
        settings: 'Linear-feel gentle tilt: HPF 24Hz, Side HPF 130Hz, +1dB air shelf > 12kHz',
      },
      {
        device: 'Glue Compressor',
        settings: 'Attack 30ms, Release Auto, Ratio 2:1, Soft Clip ON, 1.5-2.5dB GR',
      },
      {
        device: 'Limiter',
        settings: 'Ceiling -0.3 dBTP (Club -7 LUFS) or -1.0 dBTP (Streaming -11 LUFS)',
      },
    ],
  },
  {
    id: 'autotune-vocal-formant-double',
    source: 'huggingface:WithinUsAI/autotune_efx2',
    title: 'Vocal House / Trance Pitch, Formant & Double-Track Layer',
    tags: ['vocal', 'house', 'trance', 'autotune', 'formant', 'double', 'chorus', 'automation'],
    summary:
      'Extracted from WithinUsAI/autotune_efx2_god_producer_dataset: transparent pitch tuning before compression, chorus formant lift automation, and 60/40 wet-dry vocal doubling.',
    abletonChain: [
      {
        device: 'EQ Eight',
        settings: 'Pre-tuning HPF 110Hz to remove rumble before pitch detection',
      },
      {
        device: 'Auto Filter',
        settings: 'Pre-compressor placement; automate Formant/Filter +2 in chorus for vocal lift',
      },
      {
        device: 'Compressor',
        settings: 'Placed AFTER pitch/tuning (Retune 8-12ms, Humanize 20-30%) to avoid pumping artifacts',
      },
      {
        device: 'Echo',
        settings: 'Double-tracking layer: duplicate vocal hard-tuned vs natural blended 60/40',
      },
    ],
  },
];

export function findRelevantEngineeringPresets(
  query: string,
  config: ProducerConfig,
  limit = 3
): EngineeringPreset[] {
  const tokens = [
    ...query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2),
    config.mainGenre.toLowerCase(),
    config.subGenre.toLowerCase(),
    config.vocalMode,
  ];

  const scored = SOUND_ENGINEER_PRESETS.map((preset) => {
    let score = 0;
    const hay = `${preset.title} ${preset.tags.join(' ')} ${preset.summary}`.toLowerCase();
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 10;
    }
    if (preset.source.startsWith('huggingface:')) score += 3;
    return { preset, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.preset);
}
