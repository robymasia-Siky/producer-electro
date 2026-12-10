import { GOLD_PROMPT_DATABASE } from '../data/goldPromptDatabase.ts';
import {
  buildOllamaSystemPrompt,
  buildOllamaUserPrompt,
} from './producerBrain.ts';
import type {
  GeneratedPromptResult,
  LearnedExample,
  ProducerConfig,
} from '../types/producer.ts';

const LEARNED_KEY = 'producer-electro-learned-v1';

export function loadLearnedExamples(): LearnedExample[] {
  try {
    const raw = localStorage.getItem(LEARNED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LearnedExample[]) : [];
  } catch {
    return [];
  }
}

export function saveLearnedExamples(items: LearnedExample[]): void {
  try {
    localStorage.setItem(LEARNED_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function promoteToLearnedExample(
  config: ProducerConfig,
  result: GeneratedPromptResult,
  existing: LearnedExample[]
): LearnedExample[] {
  const newEntry: LearnedExample = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    source: 'user',
    targetPlatform: config.targetPlatform,
    mainGenre: config.mainGenre,
    subGenre: config.subGenre,
    bpm: config.bpm,
    vocalMode: config.vocalMode,
    stylePrompt: result.stylePrompt,
    arrangementAndLyrics: result.arrangementAndLyrics,
    excludePrompt: result.excludePrompt,
    producerNotes: result.producerNotes,
    configSnapshot: structuredClone(config),
    createdAt: new Date().toISOString(),
  };

  // Deduplicate identical stylePrompts
  const filtered = existing.filter(
    (e) => e.stylePrompt.trim().toLowerCase() !== result.stylePrompt.trim().toLowerCase()
  );
  const next = [newEntry, ...filtered].slice(0, 200);
  saveLearnedExamples(next);
  return next;
}

export function removeLearnedByStylePrompt(
  stylePrompt: string,
  existing: LearnedExample[]
): LearnedExample[] {
  const next = existing.filter(
    (e) => e.stylePrompt.trim().toLowerCase() !== stylePrompt.trim().toLowerCase()
  );
  saveLearnedExamples(next);
  return next;
}

/**
 * Dynamic Few-Shot RAG selector:
 * Ranks user-promoted Gold Examples + curated Suno v6/Udio database
 * by platform, subgenre, mainGenre, vocalMode, and BPM proximity.
 */
export function findRelevantGoldExamples(
  config: ProducerConfig,
  userLearned: LearnedExample[],
  limit = 2
): LearnedExample[] {
  const pool = [...userLearned, ...GOLD_PROMPT_DATABASE];

  const scored = pool.map((ex) => {
    let score = 0;
    if (ex.source === 'user') score += 25; // User taste always wins ties
    if (ex.targetPlatform === config.targetPlatform) score += 20;
    if (ex.subGenre === config.subGenre) score += 35;
    if (ex.mainGenre === config.mainGenre) score += 15;
    if (config.mainGenre === 'Dub' && ex.mainGenre === 'Reggae') score += 12;
    if (ex.vocalMode === config.vocalMode) score += 10;
    const bpmDiff = Math.abs(ex.bpm - config.bpm);
    if (bpmDiff <= 5) score += 10;
    else if (bpmDiff <= 12) score += 5;
    return { ex, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.ex);
}

/**
 * Exports all user-promoted Gold Examples + curated Suno v6 / Udio database
 * in standard ChatML JSONL format ready for Unsloth QLoRA fine-tuning on RTX 4060.
 */
export function exportQLoRADatasetJsonl(userLearned: LearnedExample[]): string {
  const allExamples = [...userLearned, ...GOLD_PROMPT_DATABASE];
  const lines = allExamples.map((ex) => {
    const systemText = ex.configSnapshot
      ? buildOllamaSystemPrompt(ex.configSnapshot)
      : `You are an elite electronic and reggae/dub music producer creating precision ${ex.targetPlatform.toUpperCase()} prompts for ${ex.subGenre} (${ex.bpm} BPM). Output ONLY valid JSON.`;

    const userText = ex.configSnapshot
      ? buildOllamaUserPrompt(ex.configSnapshot)
      : JSON.stringify({
          targetPlatform: ex.targetPlatform,
          mainGenre: ex.mainGenre,
          genre: ex.subGenre,
          bpm: ex.bpm,
          vocalMode: ex.vocalMode,
        });

    const assistantText = JSON.stringify({
      stylePrompt: ex.stylePrompt,
      arrangementAndLyrics: ex.arrangementAndLyrics,
      excludePrompt: ex.excludePrompt,
      producerNotes: ex.producerNotes,
    });

    return JSON.stringify({
      messages: [
        { role: 'system', content: systemText },
        { role: 'user', content: userText },
        { role: 'assistant', content: assistantText },
      ],
    });
  });

  return lines.join('\n');
}
