import { GENRE_DATABASE } from '../data/genres.ts';
import type {
  GeneratedPromptResult,
  ProducerConfig,
  QualityReport,
} from '../types/producer';

export function analyzePromptQuality(
  config: ProducerConfig,
  result: GeneratedPromptResult
): QualityReport {
  const spec = GENRE_DATABASE[config.subGenre];
  const warnings: string[] = [];
  const highlights: string[] = [];

  // 1. Genre & BPM Coherence
  let genreCoherence = 82;
  if (
    config.bpm >= spec.bpmRange.min - 4 &&
    config.bpm <= spec.bpmRange.max + 4
  ) {
    genreCoherence += 12;
    highlights.push(`BPM (${config.bpm}) centrato per ${config.subGenre}`);
  } else if (!config.blend.enabled) {
    genreCoherence -= 18;
    warnings.push(
      `BPM (${config.bpm}) fuori dal range tipico di ${config.subGenre} (${spec.bpmRange.min}-${spec.bpmRange.max})`
    );
  }
  if (config.moods.length > 0) genreCoherence = Math.min(100, genreCoherence + 6);

  // 2. Mix Clarity
  const activeMixCount = Object.values(config.mixMastering).filter((m) => m.enabled).length;
  let mixClarity = 65 + Math.min(30, activeMixCount * 4);
  if (config.mixMastering.subMono.enabled && config.mixMastering.sidechain.enabled) {
    mixClarity = Math.min(100, mixClarity + 5);
    highlights.push('Low-end protetto (Sub Mono + Sidechain attivi)');
  } else {
    warnings.push('Attiva Sub Mono e Sidechain per massima pulizia da club');
  }

  // 3. Token Efficiency
  let tokenEfficiency = 95;
  if (config.targetPlatform === 'suno') {
    const len = result.stylePrompt.length;
    if (len > config.sunoMaxChars) {
      tokenEfficiency = 50;
      warnings.push(`Style prompt supera il limite di ${config.sunoMaxChars} caratteri`);
    } else if (len >= config.sunoMaxChars * 0.55) {
      tokenEfficiency = 98;
      highlights.push(`Densità ottimale (${len}/${config.sunoMaxChars} caratteri)`);
    } else {
      tokenEfficiency = 82;
    }
  }

  // 4. Club Readiness
  let clubReadiness = 75;
  if (config.selectedInstruments.length >= 3) {
    clubReadiness += 12;
    highlights.push(`${config.selectedInstruments.length} strumenti con ruoli bilanciati`);
  } else {
    warnings.push('Aggiungi almeno 3 strumenti (es. Kick, Bass, Lead) per un arrangiamento ricco');
  }
  const activeSections = config.arrangement.filter((s) => s.enabled).length;
  if (activeSections >= 4) clubReadiness = Math.min(100, clubReadiness + 13);

  const overallScore = Math.round(
    (genreCoherence + mixClarity + tokenEfficiency + clubReadiness) / 4
  );

  return {
    overallScore,
    genreCoherence,
    mixClarity,
    tokenEfficiency,
    clubReadiness,
    warnings,
    highlights,
  };
}
