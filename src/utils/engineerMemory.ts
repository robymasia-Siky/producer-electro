import type { ProducerConfig } from '../types/producer.ts';

export interface EngineerLesson {
  id: string;
  vote: 'up' | 'down';
  subGenre: string;
  bpm: number;
  lesson: string;
  createdAt: string;
}

const STORAGE_KEY = 'pe_engineer_memory_v1';
const MAX_LESSONS = 40;

export function loadEngineerLessons(): EngineerLesson[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEngineerLesson(
  entry: Omit<EngineerLesson, 'id' | 'createdAt'>
): EngineerLesson[] {
  const existing = loadEngineerLessons();
  const next: EngineerLesson[] = [
    {
      ...entry,
      id: `eng-${Date.now()}`,
      createdAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, MAX_LESSONS);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function getEngineerRank(lessonCount: number): {
  title: string;
  level: number;
} {
  if (lessonCount >= 25) return { title: 'Mastering Genius', level: 4 };
  if (lessonCount >= 12) return { title: 'Senior Sound Engineer', level: 3 };
  if (lessonCount >= 4) return { title: 'Studio Mix Engineer', level: 2 };
  return { title: 'Assistant Engineer', level: 1 };
}

export function buildEvolvingMemoryBlock(
  lessons: EngineerLesson[],
  config: ProducerConfig
): string {
  if (lessons.length === 0) return '';
  const positive = lessons
    .filter((l) => l.vote === 'up')
    .sort((a, b) => (a.subGenre === config.subGenre ? -1 : b.subGenre === config.subGenre ? 1 : 0))
    .slice(0, 5);
  const negative = lessons.filter((l) => l.vote === 'down').slice(0, 3);

  const lines: string[] = ['EVOLVING STUDIO MEMORY (learned from producer feedback):'];
  for (const p of positive) {
    lines.push(`- LIKED [${p.subGenre} @ ${p.bpm} BPM]: ${p.lesson}`);
  }
  for (const n of negative) {
    lines.push(`- AVOID [${n.subGenre} @ ${n.bpm} BPM]: ${n.lesson}`);
  }
  return lines.join('\n');
}
