import { GENRE_DATABASE } from '../../src/data/genres.ts';
import type { KeyOption, ProducerConfig } from '../../src/types/producer.ts';

export interface AbletonMidiNote {
  pitch: number;
  start_time: number;
  duration: number;
  velocity: number;
  mute?: boolean;
}

export interface AbletonMidiTrackPlan {
  trackName: string;
  clipName: string;
  nativeInstrument: string;
  lengthBeats: number;
  notes: AbletonMidiNote[];
}

const ROOT_MIDI_MAP: Record<string, number> = {
  C: 36,
  'C#': 37,
  Db: 37,
  D: 38,
  'D#': 39,
  Eb: 39,
  E: 40,
  F: 41,
  'F#': 42,
  Gb: 42,
  G: 43,
  'G#': 44,
  Ab: 44,
  A: 45,
  Bb: 46,
  'A#': 46,
  B: 47,
};

function parseKeyRootAndScale(key: KeyOption, fallback: KeyOption): { root: number; intervals: number[] } {
  const effective = key === 'AI Decide' ? fallback : key;
  const match = effective.match(/^([A-G][#b]?)\s*(.*)$/i);
  const rootName = match ? match[1] : 'A';
  const modeStr = (match ? match[2] : 'minor').toLowerCase();
  const root = ROOT_MIDI_MAP[rootName] ?? 45;

  if (modeStr.includes('major')) return { root, intervals: [0, 2, 4, 5, 7, 9, 11] };
  if (modeStr.includes('phrygian')) return { root, intervals: [0, 1, 3, 5, 7, 8, 10] };
  if (modeStr.includes('dorian')) return { root, intervals: [0, 2, 3, 5, 7, 9, 10] };
  if (modeStr.includes('harmonic')) return { root, intervals: [0, 2, 3, 5, 7, 8, 11] };
  return { root, intervals: [0, 2, 3, 5, 7, 8, 10] }; // natural minor
}

export function buildMidiPackForConfig(config: ProducerConfig): AbletonMidiTrackPlan[] {
  const spec = GENRE_DATABASE[config.subGenre];
  const { root, intervals } = parseKeyRootAndScale(config.key, spec.defaultKey);
  const isDub = config.mainGenre === 'Dub' || config.groove === 'Half-Time Dub';
  const isBroken = config.groove === 'Broken / Syncopated';

  // 1. Drums / Kick & Hat Groove (16 beats = 4 bars)
  const drumNotes: AbletonMidiNote[] = [];
  for (let bar = 0; bar < 4; bar++) {
    const base = bar * 4;
    if (isDub) {
      // One-drop / half-time dub kick on 3, rimshot on 3, offbeat hats
      drumNotes.push({ pitch: 36, start_time: base + 2, duration: 0.4, velocity: 118 });
      drumNotes.push({ pitch: 37, start_time: base + 2, duration: 0.25, velocity: 105 });
    } else if (isBroken) {
      drumNotes.push({ pitch: 36, start_time: base + 0, duration: 0.4, velocity: 120 });
      drumNotes.push({ pitch: 36, start_time: base + 1.5, duration: 0.4, velocity: 110 });
      drumNotes.push({ pitch: 38, start_time: base + 1, duration: 0.25, velocity: 108 });
      drumNotes.push({ pitch: 38, start_time: base + 3, duration: 0.25, velocity: 112 });
    } else {
      // 4/4 electronic kick + clap on 2 & 4
      for (let beat = 0; beat < 4; beat++) {
        drumNotes.push({ pitch: 36, start_time: base + beat, duration: 0.4, velocity: 120 });
      }
      drumNotes.push({ pitch: 39, start_time: base + 1, duration: 0.25, velocity: 106 });
      drumNotes.push({ pitch: 39, start_time: base + 3, duration: 0.25, velocity: 108 });
    }
    // Offbeat open hi-hat (46) + 16th closed hats (42)
    for (let step = 0; step < 16; step++) {
      const t = base + step * 0.25;
      if (step % 4 === 2) {
        drumNotes.push({ pitch: 46, start_time: t, duration: 0.22, velocity: 98 });
      } else if (step % 2 === 1) {
        drumNotes.push({ pitch: 42, start_time: t, duration: 0.15, velocity: 72 });
      }
    }
  }

  // 2. Rolling Bassline (in Key)
  const bassNotes: AbletonMidiNote[] = [];
  const subRoot = root;
  const fifth = root + intervals[4];
  const minorThird = root + intervals[2];
  for (let bar = 0; bar < 4; bar++) {
    const base = bar * 4;
    if (isDub) {
      bassNotes.push({ pitch: subRoot, start_time: base + 0, duration: 1.25, velocity: 112 });
      bassNotes.push({ pitch: minorThird, start_time: base + 1.5, duration: 0.5, velocity: 95 });
      bassNotes.push({ pitch: fifth, start_time: base + 2.5, duration: 1.0, velocity: 105 });
    } else {
      // Rolling 16th bassline avoiding downbeat clash
      for (let step = 0; step < 16; step++) {
        if (step % 4 === 0) continue; // space for kick
        const pitch = step % 8 === 7 ? fifth : step % 4 === 2 ? subRoot : subRoot;
        bassNotes.push({
          pitch,
          start_time: base + step * 0.25,
          duration: 0.2,
          velocity: step % 4 === 2 ? 112 : 90,
        });
      }
    }
  }

  // 3. Chord / Pad Progression (octave +1)
  const padNotes: AbletonMidiNote[] = [];
  const padBase = root + 12;
  const chordRoots = [0, 3, 5, 4]; // i - iv - VI - v
  chordRoots.forEach((deg, bar) => {
    const start = bar * 4;
    const n1 = padBase + intervals[deg % intervals.length];
    const n2 = padBase + intervals[(deg + 2) % intervals.length];
    const n3 = padBase + intervals[(deg + 4) % intervals.length];
    for (const pitch of [n1, n2, n3]) {
      padNotes.push({ pitch, start_time: start, duration: 3.85, velocity: 84 });
    }
  });

  // 4. Hypnotic Arp / Lead (octave +2)
  const arpNotes: AbletonMidiNote[] = [];
  const arpBase = root + 24;
  const arpPattern = [0, 2, 4, 2, 5, 4, 2, 1];
  for (let bar = 0; bar < 4; bar++) {
    const base = bar * 4;
    for (let i = 0; i < 8; i++) {
      const deg = arpPattern[i % arpPattern.length];
      arpNotes.push({
        pitch: arpBase + intervals[deg % intervals.length],
        start_time: base + i * 0.5,
        duration: 0.3,
        velocity: i % 2 === 0 ? 100 : 78,
      });
    }
  }

  return [
    {
      trackName: `PE Drums (${config.subGenre})`,
      clipName: `${config.bpm} BPM Groove`,
      nativeInstrument: 'Drum Rack',
      lengthBeats: 16,
      notes: drumNotes,
    },
    {
      trackName: `PE Sub & Bass`,
      clipName: `Bassline (${config.key})`,
      nativeInstrument: 'Operator',
      lengthBeats: 16,
      notes: bassNotes,
    },
    {
      trackName: `PE Pad / Chords`,
      clipName: `Progression (${config.key})`,
      nativeInstrument: 'Wavetable',
      lengthBeats: 16,
      notes: padNotes,
    },
    {
      trackName: `PE Lead / Arp`,
      clipName: `Hypnotic Arp`,
      nativeInstrument: 'Drift',
      lengthBeats: 16,
      notes: arpNotes,
    },
  ];
}
