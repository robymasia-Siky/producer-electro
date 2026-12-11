export interface SoundEngineeringRule {
  id: string;
  domain: 'frequency' | 'dynamics' | 'stereo' | 'automation' | 'mastering' | 'ableton';
  title: string;
  rule: string;
  abletonDevices: string[];
}

export const SOUND_ENGINEERING_KNOWLEDGE: SoundEngineeringRule[] = [
  {
    id: 'sub-mono-phase',
    domain: 'stereo',
    title: 'Sub-Bass Mono & Phase Coherence (< 120 Hz)',
    rule: 'Keep sub-bass fundamentals (20-90 Hz) strictly mono using Utility Bass Mono < 120 Hz and M/S EQ high-passing the Side channel below 130 Hz so club PA subwoofers never suffer phase cancellation.',
    abletonDevices: ['Utility', 'EQ Eight'],
  },
  {
    id: 'kick-bass-separation',
    domain: 'frequency',
    title: 'Kick vs Bass Pocket Carving',
    rule: 'Identify kick fundamental (typically 50-65 Hz in Techno/House); carve 2-4 dB at that exact frequency on the bassline with EQ Eight, and apply tempo-synced Sidechain Compression (release ~1/16 note = 60000 / (BPM * 4) ms) so the transient punches cleanly.',
    abletonDevices: ['EQ Eight', 'Compressor'],
  },
  {
    id: 'mud-zone-control',
    domain: 'frequency',
    title: 'Low-Mid Mud Carving (200-400 Hz)',
    rule: 'Cut 2-3 dB around 220-350 Hz on pads, reverb returns, and dense synth chords to keep warmth without boxiness or masking the snare/clap body.',
    abletonDevices: ['EQ Eight'],
  },
  {
    id: 'vocal-lead-presence',
    domain: 'frequency',
    title: 'Presence & Air Separation (2.5-12 kHz)',
    rule: 'Give lead synths and vocals clarity at 2.5-4.5 kHz while gently dipping the competing pad bus by 1.5 dB in the same band; add analog air above 10 kHz with a smooth high shelf.',
    abletonDevices: ['EQ Eight', 'Saturator'],
  },
  {
    id: 'bus-glue-compression',
    domain: 'dynamics',
    title: 'Drum & Master Bus Glue',
    rule: 'Use Glue Compressor with 10-30 ms attack (to let kick/snare transients pass), auto-release, 2:1 or 4:1 ratio, targeting 1-3 dB gain reduction for cohesive analog punch.',
    abletonDevices: ['Glue Compressor'],
  },
  {
    id: 'harmonic-saturation',
    domain: 'dynamics',
    title: 'Soft Clipping & Harmonic Density',
    rule: 'Apply subtle Saturator (Analog Clip / Soft Sine, 2-4 dB drive with output compensation) on drum busses and sub harmonics so bass translates on small laptop/phone speakers without eating headroom.',
    abletonDevices: ['Saturator'],
  },
  {
    id: 'automation-tension-release',
    domain: 'automation',
    title: 'Build-up & Drop Automation Architecture',
    rule: 'In Build-ups, automate Auto Filter (HPF sweep 30 Hz -> 450 Hz or LPF opening 250 Hz -> 18 kHz), automate Echo Feedback / Reverb Dry-Wet upward on the last 4 bars, then snap back to dry tight punch on Beat 1 of the Drop.',
    abletonDevices: ['Auto Filter', 'Echo', 'Reverb'],
  },
  {
    id: 'dub-spatial-throws',
    domain: 'automation',
    title: 'Dub & Breakdown Spatial Throws',
    rule: 'Automate Echo Send / Dry-Wet on single snare hits or vocal phrases rather than leaving heavy delay static; keep low frequencies out of Reverb/Echo returns with an internal HPF > 250 Hz.',
    abletonDevices: ['Echo', 'Reverb', 'EQ Eight'],
  },
  {
    id: 'gain-staging-mastering',
    domain: 'mastering',
    title: 'Gain Staging, LUFS & True Peak Ceiling',
    rule: 'Maintain -6 dBFS pre-master headroom before the final Limiter. Target -6 to -8 LUFS (-0.3 dBTP ceiling) for Club/Festival DJ masters, or -10 to -12 LUFS (-1.0 dBTP ceiling) for Streaming.',
    abletonDevices: ['Utility', 'Limiter'],
  },
];

export function buildSoundEngineerBrief(bpm: number): string {
  const sixteenthMs = Math.round(60000 / (Math.max(60, bpm) * 4));
  const summaryLines = SOUND_ENGINEERING_KNOWLEDGE.map(
    (r) => `- ${r.title}: ${r.rule} [Ableton: ${r.abletonDevices.join(', ')}]`
  ).join('\n');
  return `SOUND ENGINEERING & MASTERING RULES (at ${bpm} BPM, 1/16 note = ${sixteenthMs} ms):\n${summaryLines}`;
}
