import type { KeyOption } from '../types/producer.ts';

export interface CamelotInfo {
  code: string;
  label: string;
  rootMidi: number;
  intervals: number[]; // semitone offsets for chord/scale preview
}

export const CAMELOT_MAP: Record<KeyOption, CamelotInfo> = {
  'AI Decide': { code: 'AUTO', label: 'AI Decide', rootMidi: 57, intervals: [0, 3, 7] },
  'C minor': { code: '5A', label: 'C minor · 5A', rootMidi: 48, intervals: [0, 3, 7, 10] },
  'C major': { code: '8B', label: 'C major · 8B', rootMidi: 48, intervals: [0, 4, 7, 11] },
  'C# minor': { code: '12A', label: 'C# minor · 12A', rootMidi: 49, intervals: [0, 3, 7, 10] },
  'D minor': { code: '7A', label: 'D minor · 7A', rootMidi: 50, intervals: [0, 3, 7, 10] },
  'D major': { code: '10B', label: 'D major · 10B', rootMidi: 50, intervals: [0, 4, 7, 11] },
  'D# minor': { code: '2A', label: 'D# minor · 2A', rootMidi: 51, intervals: [0, 3, 7, 10] },
  'E minor': { code: '9A', label: 'E minor · 9A', rootMidi: 52, intervals: [0, 3, 7, 10] },
  'E Phrygian': { code: '9A*', label: 'E Phrygian · 9A*', rootMidi: 52, intervals: [0, 1, 7, 10] },
  'F minor': { code: '4A', label: 'F minor · 4A', rootMidi: 53, intervals: [0, 3, 7, 10] },
  'F# minor': { code: '11A', label: 'F# minor · 11A', rootMidi: 54, intervals: [0, 3, 7, 10] },
  'G minor': { code: '6A', label: 'G minor · 6A', rootMidi: 55, intervals: [0, 3, 7, 10] },
  'G Dorian': { code: '6A*', label: 'G Dorian · 6A*', rootMidi: 55, intervals: [0, 3, 7, 9] },
  'G# minor': { code: '1A', label: 'G# minor · 1A', rootMidi: 56, intervals: [0, 3, 7, 10] },
  'A minor': { code: '8A', label: 'A minor · 8A', rootMidi: 57, intervals: [0, 3, 7, 10] },
  'A Harmonic Minor': {
    code: '8A*',
    label: 'A Harmonic Minor · 8A*',
    rootMidi: 57,
    intervals: [0, 3, 7, 11],
  },
  'Bb minor': { code: '3A', label: 'Bb minor · 3A', rootMidi: 58, intervals: [0, 3, 7, 10] },
  'B minor': { code: '10A', label: 'B minor · 10A', rootMidi: 59, intervals: [0, 3, 7, 10] },
};

export function getCamelotLabel(key: KeyOption): string {
  return CAMELOT_MAP[key]?.label ?? key;
}

export function getCompatibleCamelotCodes(key: KeyOption): string[] {
  const info = CAMELOT_MAP[key];
  if (!info || info.code === 'AUTO') return [];
  const num = parseInt(info.code, 10);
  const letter = info.code.includes('B') ? 'B' : 'A';
  if (Number.isNaN(num)) return [];
  const prev = num === 1 ? 12 : num - 1;
  const next = num === 12 ? 1 : num + 1;
  const relLetter = letter === 'A' ? 'B' : 'A';
  return [`${num}${letter}`, `${prev}${letter}`, `${next}${letter}`, `${num}${relLetter}`];
}
