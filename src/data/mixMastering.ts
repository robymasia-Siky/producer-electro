import type { MixMasteringState } from '../types/producer.ts';

export const DEFAULT_MIX_STATE: MixMasteringState = {
  sidechain: { enabled: true, value: 'Classic 4/4 Pump' },
  subMono: { enabled: true, value: 'Mono <120Hz' },
  kickCharacter: { enabled: true, value: 'Punchy 909' },
  bassTexture: { enabled: false, value: 'Tube Saturated' },
  stereoWidth: { enabled: true, value: 'Club Mono-Safe' },
  midSide: { enabled: false, value: 'M/S Wide Sides' },
  reverbEngine: { enabled: false, value: 'Tight Club Room' },
  delayMatrix: { enabled: false, value: 'Analog Tape Echo' },
  busCompression: { enabled: true, value: 'SSL G-Bus Glue' },
  transientShaper: { enabled: false, value: 'Punchy Attack' },
  saturation: { enabled: false, value: 'Warm Tape 15ips' },
  loudnessTarget: { enabled: true, value: 'Club Ready -8 LUFS' },
  headroomCeiling: { enabled: false, value: '-0.3 dBTP Club Loud' },
  spectralTilt: { enabled: false, value: 'Warm Analog' },
  mediumEra: { enabled: false, value: 'Modern 2026 Festival' },
};

export interface MixModuleMeta<T extends string = string> {
  key: keyof MixMasteringState;
  label: string;
  category: 'Dynamics & Low-End' | 'Space & Modulation' | 'Tone & Mastering';
  description: string;
  options: readonly T[];
}

export type MixModuleMetaMap = {
  [K in keyof MixMasteringState]: MixModuleMeta<MixMasteringState[K]['value']>;
};

export const MIX_MODULE_META: MixModuleMetaMap = {
  sidechain: {
    key: 'sidechain',
    label: 'Sidechain Ducking',
    category: 'Dynamics & Low-End',
    description:
      'Controlla il ducking ritmico di basso, pad e synth sul transient della cassa per dare respiro e groove al mix.',
    options: [
      'Subtle Glue',
      'Classic 4/4 Pump',
      'Heavy French-House Duck',
      'Offbeat Dub Duck',
      'Ghost Kick Trigger',
    ],
  },
  subMono: {
    key: 'subMono',
    label: 'Sub-Bass Mono Compatibility',
    category: 'Dynamics & Low-End',
    description:
      'Collassa le frequenze ultra-basse in mono per evitare cancellazioni di fase sui subwoofer dei club.',
    options: ['Mono <80Hz', 'Mono <90Hz', 'Mono <120Hz', 'Wide Stereo Sub'],
  },
  kickCharacter: {
    key: 'kickCharacter',
    label: 'Kick Drum Character',
    category: 'Dynamics & Low-End',
    description:
      'Definisce l’attacco, il corpo e il decadimento della cassa in base al sistema audio e al sottogenere.',
    options: [
      'Deep Analog 808',
      'Punchy 909',
      'Clicky Transient',
      'Distorted Industrial',
      'Warm Subby',
      'Warehouse Rumble',
    ],
  },
  bassTexture: {
    key: 'bassTexture',
    label: 'Bass Harmonic Texture',
    category: 'Dynamics & Low-End',
    description:
      'Imposta il timbro armonico della linea di basso, dalla purezza sub-sinusoidale alla risonanza acida.',
    options: [
      'Pure Sine Sub',
      'Tube Saturated',
      'Acid 303 Resonant',
      'Rolling 16th Psy',
      'Reese Wide',
      'FM Pluck Sub',
    ],
  },
  stereoWidth: {
    key: 'stereoWidth',
    label: 'Stereo Field Width',
    category: 'Space & Modulation',
    description:
      'Regola l’ampiezza stereofonica tra compatibilità mono da club e spazialità binaurale immersiva.',
    options: [
      'Club Mono-Safe',
      'Wide Atmospheric',
      'Hyper-Wide Binaural',
      'Haas Micro-Spread',
    ],
  },
  midSide: {
    key: 'midSide',
    label: 'Mid / Side Matrix',
    category: 'Space & Modulation',
    description:
      'Separa l’energia centrale (kick/sub/snare) dall’apertura laterale (pad, riverberi, top percussivi).',
    options: [
      'M/S Wide Sides',
      'Focused Center Punch',
      '3D Binaural Depth',
      'Balanced Stereo',
    ],
  },
  reverbEngine: {
    key: 'reverbEngine',
    label: 'Reverb Space Engine',
    category: 'Space & Modulation',
    description:
      'Sceglie l’ambiente spaziale principale: dalla molla dub giamaicana alle code shimmer da festival.',
    options: [
      'Spring Dub Tank',
      'Vintage Plate',
      'Massive Shimmer Hall',
      'Tight Club Room',
      'Bone Dry',
      'Gated 80s Hall',
    ],
  },
  delayMatrix: {
    key: 'delayMatrix',
    label: 'Delay & Echo Matrix',
    category: 'Space & Modulation',
    description:
      'Configura la tipologia di eco ritmico o feedback analogico per profondità e transizioni.',
    options: [
      'Analog Tape Echo',
      'Dotted-8th Ping-Pong',
      'Dub Feedback Oscillation',
      'Slapback',
      'Granular Pitch Delay',
    ],
  },
  busCompression: {
    key: 'busCompression',
    label: 'Mix Bus Compression',
    category: 'Tone & Mastering',
    description:
      'Incolla gli elementi del brano sul master bus con compressione VCA, parallela, OTT o limiter da club.',
    options: [
      'SSL G-Bus Glue',
      'Parallel NY Crunch',
      'Heavy Brickwall Club',
      'Open Dynamic',
      'Multiband OTT Glue',
    ],
  },
  transientShaper: {
    key: 'transientShaper',
    label: 'Transient & Drum Bus',
    category: 'Tone & Mastering',
    description:
      'Scolpisce l’attacco iniziale di percussioni e synth o controlla il sustain per un groove chirurgico.',
    options: [
      'Punchy Attack',
      'Smoothed Sustain',
      'Clipped Drum Bus',
      'Snappy Tops',
    ],
  },
  saturation: {
    key: 'saturation',
    label: 'Analog / Tape Saturation',
    category: 'Tone & Mastering',
    description:
      'Aggiunge armoniche calde da nastro magnetico, valvole, soft clipper o bitcrush lo-fi.',
    options: [
      'Warm Tape 15ips',
      'Tube Overdrive',
      'Console Analog Heat',
      'Crisp Digital',
      'Lo-Fi Bitcrushed',
      'Soft Clipper Drive',
    ],
  },
  loudnessTarget: {
    key: 'loudnessTarget',
    label: 'Mastering Loudness (LUFS)',
    category: 'Tone & Mastering',
    description:
      'Target di pressione sonora integrata per bilanciare dinamica e impatto su vinile, streaming o festival.',
    options: [
      'Festival -6 LUFS',
      'Club Ready -8 LUFS',
      'Streaming -10 LUFS',
      'Dynamic Vinyl -12 LUFS',
      'Audiophile -14 LUFS',
    ],
  },
  headroomCeiling: {
    key: 'headroomCeiling',
    label: 'True Peak Ceiling',
    category: 'Tone & Mastering',
    description:
      'Imposta il tetto dBTP finale del limiter di mastering per evitare inter-sample peaks sui codec streaming o CDJ.',
    options: ['-0.3 dBTP Club Loud', '-1.0 dBTP Streaming', 'Analog 0dBVU Warm'],
  },
  spectralTilt: {
    key: 'spectralTilt',
    label: 'Spectral EQ Tilt',
    category: 'Tone & Mastering',
    description:
      'Bilanciamento tonale globale dello spettro tra sub profondi, calore analogico o alte frequenze levigate.',
    options: [
      'Sub-Heavy Dark',
      'Warm Analog',
      'Crisp Modern Highs',
      'Mid-Scooped',
      'De-Harsh Smooth',
    ],
  },
  mediumEra: {
    key: 'mediumEra',
    label: 'Medium & Sonic Era',
    category: 'Tone & Mastering',
    description:
      'Impronta sonora storica del supporto di riferimento: acetato dubplate, vinile 90s, master Berlino o festival 2026.',
    options: [
      '90s Analog Vinyl',
      '2000s CDJ Club',
      'Modern 2026 Festival',
      'Dubplate Acetate',
      'Berlin Tape Master',
    ],
  },
};

export const MIX_MODULE_LIST = Object.values(MIX_MODULE_META);
