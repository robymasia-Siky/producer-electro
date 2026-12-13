/**
 * Shared prompt & metatag bridge between Producer-AI Pro and ACE-Step 1.5.
 */

export interface PreparedAceStepPrompt {
  caption: string;
  lyrics: string;
  structureSummary: string;
  usedProducerProPrompt: boolean;
}

const SKIP_BRACKET_PATTERNS = [
  /^instrumental$/i,
  /^vocal\s*mode/i,
  /^vocals?\s*:\s*none/i,
  /^no\s*vocals?$/i,
];

/**
 * Extracts compact structural section cues from Producer-AI Pro's `[Section ...]`
 * metatags so instrumental DiT generations receive the intended arrangement flow.
 */
export function extractArrangementStructureSummary(
  arrangementAndLyrics?: string,
  maxChars = 260
): string {
  if (!arrangementAndLyrics?.trim()) return '';

  const cues: string[] = [];
  const seen = new Set<string>();
  const matches = arrangementAndLyrics.matchAll(/\[([^\]\r\n]+)\]/g);

  for (const m of matches) {
    const raw = m[1].trim().replace(/\s+/g, ' ');
    if (!raw) continue;
    if (SKIP_BRACKET_PATTERNS.some((rx) => rx.test(raw))) continue;
    const norm = raw.toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    cues.push(raw);
    if (cues.length >= 8) break;
  }

  if (cues.length === 0) return '';

  let joined = '';
  for (const cue of cues) {
    const candidate = joined ? `${joined} -> ${cue}` : cue;
    if (candidate.length > maxChars) break;
    joined = candidate;
  }
  return joined;
}

/**
 * Resolves exact ACE-Step `caption` and `lyrics` fields from Producer-AI Pro output.
 * Matches acestep.cpp's `[Instrumental]` sentinel (`vocal_language = "unknown"`) while
 * optionally carrying Producer-AI Pro's structural cues inside `caption`.
 */
export function prepareAceStepPromptInputs(params: {
  stylePrompt?: string;
  arrangementAndLyrics?: string;
  isInstrumental: boolean;
  fallbackCaption: string;
  injectArrangementIntoCaption?: boolean;
}): PreparedAceStepPrompt {
  const usedProducerProPrompt = Boolean(params.stylePrompt?.trim());
  const baseCaption =
    (params.stylePrompt || '').trim() || params.fallbackCaption.trim();
  const structureSummary = extractArrangementStructureSummary(
    params.arrangementAndLyrics
  );

  if (params.isInstrumental) {
    const shouldInject =
      params.injectArrangementIntoCaption !== false &&
      structureSummary.length > 0 &&
      !baseCaption.toLowerCase().includes('arrangement:');

    const caption = shouldInject
      ? `${baseCaption} | Arrangement: ${structureSummary}`
      : baseCaption;

    return {
      caption,
      lyrics: '[Instrumental]',
      structureSummary,
      usedProducerProPrompt,
    };
  }

  return {
    caption: baseCaption,
    lyrics: (params.arrangementAndLyrics || '').trim(),
    structureSummary,
    usedProducerProPrompt,
  };
}
