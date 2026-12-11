import { OLLAMA_CONFIG } from './config.ts';
import {
  buildDeterministicPrompt,
  buildOllamaSystemPrompt,
  buildOllamaUserPrompt,
  buildSmartInstrumentSelection,
  enforceMandatoryPromptFields,
  validateOrRepairArrangement,
} from '../../src/utils/producerBrain.ts';
import {
  PRODUCER_DNA_DATABASE,
  findProducerDnaByQuery,
  type ProducerDnaSignature,
} from '../../src/data/producerDnaDatabase.ts';
import { GENRE_DATABASE } from '../../src/data/genres.ts';
import { WORLD_INSTRUMENTS } from '../../src/data/instruments.ts';
import type {
  ConceptSparkOption,
  GeneratedPromptResult,
  InstrumentRole,
  LearnedExample,
  LyricSparkOption,
  ProducerConfig,
  SelectedInstrument,
} from '../../src/types/producer';

interface OllamaChatResponse {
  message?: { content?: string };
  response?: string;
}

export function extractJsonFromLlmText(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const candidates: string[] = [trimmed];

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    candidates.unshift(fenceMatch[1].trim());
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

export class LocalLlmClient {
  private endpoint: string;
  private fetchImpl: typeof fetch;

  constructor(
    endpoint = OLLAMA_CONFIG.endpoint,
    fetchImpl: typeof fetch = globalThis.fetch
  ) {
    this.endpoint = endpoint.replace(/\/$/, '');
    this.fetchImpl = fetchImpl;
  }

  async generatePrompt(
    config: ProducerConfig,
    goldExamples: LearnedExample[] = []
  ): Promise<GeneratedPromptResult> {
    if (config.generationMode === 'instant') {
      return buildDeterministicPrompt(config);
    }

    const fallback = buildDeterministicPrompt(config);
    const model = config.ollamaModel || OLLAMA_CONFIG.defaultModel;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OLLAMA_CONFIG.requestTimeoutMs);

    const isThinkingCapable =
      model.toLowerCase().includes('producer-pro') ||
      model.toLowerCase().includes('producer-ai') ||
      model.toLowerCase().includes('spark') ||
      model.toLowerCase().includes('qwen3') ||
      model.toLowerCase().includes('deepseek');

    try {
      const res = await this.fetchImpl(`${this.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          ...(isThinkingCapable ? { think: false } : {}),
          format: 'json',
          options: {
            temperature: 0.82,
            top_p: 0.92,
            repeat_penalty: 1.18,
            seed: Math.floor(Math.random() * 1_000_000),
            num_predict: 1400,
          },
          messages: [
            { role: 'system', content: buildOllamaSystemPrompt(config) },
            { role: 'user', content: buildOllamaUserPrompt(config, goldExamples) },
          ],
        }),
      });

      if (!res.ok) {
        return fallback;
      }

      const data = (await res.json()) as OllamaChatResponse;
      const content = data.message?.content ?? data.response ?? '';
      const parsed = extractJsonFromLlmText(content);
      if (!parsed || typeof parsed.stylePrompt !== 'string' || !parsed.stylePrompt.trim()) {
        return fallback;
      }

      const stylePrompt = enforceMandatoryPromptFields(parsed.stylePrompt.trim(), config);

      const rawArrangement = Array.isArray(parsed.arrangementAndLyrics)
        ? parsed.arrangementAndLyrics.map((s) => String(s)).join('\n\n')
        : typeof parsed.arrangementAndLyrics === 'string'
          ? parsed.arrangementAndLyrics
          : '';

      const arrangementAndLyrics = rawArrangement
        ? validateOrRepairArrangement(
            rawArrangement,
            config,
            fallback.arrangementAndLyrics
          )
        : fallback.arrangementAndLyrics;

      const excludePrompt =
        typeof parsed.excludePrompt === 'string' && parsed.excludePrompt.trim()
          ? parsed.excludePrompt.trim()
          : fallback.excludePrompt;

      const producerNotes = Array.isArray(parsed.producerNotes)
        ? parsed.producerNotes.map((n) => String(n)).filter(Boolean)
        : fallback.producerNotes;

      const trackTitle =
        typeof parsed.trackTitle === 'string' && parsed.trackTitle.trim()
          ? parsed.trackTitle.trim()
          : fallback.trackTitle;

      const coverArtPrompt =
        typeof parsed.coverArtPrompt === 'string' && parsed.coverArtPrompt.trim()
          ? parsed.coverArtPrompt.trim()
          : fallback.coverArtPrompt;

      return {
        trackTitle,
        stylePrompt,
        arrangementAndLyrics,
        excludePrompt,
        coverArtPrompt,
        producerNotes,
        engineUsed: 'ollama',
        modelName: model,
        targetPlatform: config.targetPlatform,
        generatedAt: new Date().toISOString(),
      };
    } catch {
      return fallback;
    } finally {
      clearTimeout(timer);
    }
  }

  async generateConceptSparks(
    config: ProducerConfig,
    goldExamples: LearnedExample[] = []
  ): Promise<ConceptSparkOption[]> {
    const fallbackByGenre: Record<string, ConceptSparkOption[]> = {
      House: [
        {
          title: 'Sunset Terrace Groove',
          concept: `Warm ${config.subGenre} rooftop session at dusk, analog Rhodes chords floating over a velvety subline and swung 909 hats.`,
          vibeTag: 'Warm & Groovy',
        },
        {
          title: '3AM Underground Loft',
          concept: `Intimate late-night ${config.subGenre} club cut, soulful vocal fragments echoing through tape delay and tight pocket percussion.`,
          vibeTag: 'Deep & Hypnotic',
        },
        {
          title: 'Coastal Analog Mirage',
          concept: `Organic ${config.subGenre} sunset journey, hand percussion weaving around warm Juno filter sweeps and deep sub pressure.`,
          vibeTag: 'Organic & Emotional',
        },
      ],
      Techno: [
        {
          title: 'Berlin 4AM Monolith',
          concept: `Cavernous ${config.subGenre} concrete warehouse at 4AM, relentless sub-rumble and strobing modular arpeggios cutting through fog.`,
          vibeTag: 'Dark & Driving',
        },
        {
          title: 'High-Voltage Rain',
          concept: `Rain-slicked futuristic megalopolis ${config.subGenre}, cold metallic clangs, acid 303 resonance and razor-sharp percussion.`,
          vibeTag: 'Industrial & Acidic',
        },
        {
          title: 'Subterranean Ritual',
          concept: `Hypnotic ${config.subGenre} analog pulse slowly evolving with tension-building noise sweeps and cavernous hall reverb.`,
          vibeTag: 'Hypnotic & Deep',
        },
      ],
      Dub: [
        {
          title: 'Kingston Sound System',
          concept: `1970s ${config.subGenre} analog console session, heavy sub-bass drenched in spring tank reverb and Space Echo feedback.`,
          vibeTag: 'Roots & Analog',
        },
        {
          title: 'Orbital Tape Echo',
          concept: `Late-night cosmic ${config.subGenre} transmission, muted horn stabs and melodica phrases dissolving into endless delay.`,
          vibeTag: 'Spacey & Trippy',
        },
        {
          title: 'London Dubplate Pressure',
          concept: `Misty warehouse ${config.subGenre} dubplate cut, seismic sub weight with crisp rimshots and psychedelic delay oscillations.`,
          vibeTag: 'Heavyweight Sub',
        },
      ],
      Trance: [
        {
          title: 'Laser Horizon Climax',
          concept: `Mainstage festival ${config.subGenre} under laser-lit night sky, soaring supersaw anthem rising from an ethereal breakdown.`,
          vibeTag: 'Euphoric & Epic',
        },
        {
          title: 'Bioluminescent Forest',
          concept: `Midnight ${config.subGenre} ritual, rolling 16th bassline locked with squelchy FM leads and hypnotic cosmic sweeps.`,
          vibeTag: 'Psychedelic & Fast',
        },
        {
          title: 'Celestial Arpeggio',
          concept: `High-altitude ${config.subGenre} journey, crystalline arpeggios cascading over emotional minor chord progressions.`,
          vibeTag: 'Uplifting & Atmospheric',
        },
      ],
      Fusion: [
        {
          title: 'Cross-Pollinated Club',
          concept: `Hybrid ${config.subGenre} merging warm swung dub chords with relentless driving techno percussion.`,
          vibeTag: 'Hybrid & Experimental',
        },
        {
          title: 'Afro-Futurist Ritual',
          concept: `Warehouse ${config.subGenre} blending polyrhythmic hand drums with dark melodic modular synth leads.`,
          vibeTag: 'Tribal & Futuristic',
        },
        {
          title: 'Acid Horizon',
          concept: `303 acid squelch colliding with euphoric breakdowns over a broken-beat ${config.subGenre} foundation.`,
          vibeTag: 'Acidic & Energetic',
        },
      ],
    };

    const fallback = fallbackByGenre[config.mainGenre] ?? fallbackByGenre.Techno;
    if (config.generationMode === 'instant') {
      return fallback;
    }

    const model = config.ollamaModel || OLLAMA_CONFIG.defaultModel;
    const isThinkingCapable =
      model.toLowerCase().includes('producer-pro') ||
      model.toLowerCase().includes('producer-ai') ||
      model.toLowerCase().includes('spark') ||
      model.toLowerCase().includes('qwen3') ||
      model.toLowerCase().includes('deepseek');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);

    try {
      const res = await this.fetchImpl(`${this.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          ...(isThinkingCapable ? { think: false } : {}),
          format: 'json',
          options: {
            temperature: 0.95,
            top_p: 0.92,
            repeat_penalty: 1.2,
            seed: Math.floor(Math.random() * 1_000_000),
            num_predict: 700,
          },
          messages: [
            {
              role: 'system',
              content:
                'You are an elite electronic & reggae/dub producer. Output ONLY valid JSON: {"sparks":[{"title":"2-4 words","concept":"vivid 1-sentence sonic/venue/mood concept","vibeTag":"2 words"}]}. Return exactly 3 RADICALLY DIFFERENT creative angles strictly following ALL user selections (genre, blend, BPM, key, groove, energy, moods, instruments, vocalMode): 1) Dark/Underground Club, 2) Emotional/Atmospheric/Story, 3) Experimental/Peak-Time/Hybrid. Never repeat generic clichés.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                genre: config.subGenre,
                mainGenre: config.mainGenre,
                blend: config.blend.enabled
                  ? `${config.blend.secondarySubGenre} (${100 - config.blend.ratio}%)`
                  : null,
                bpm: config.bpm,
                key: config.key,
                groove: config.groove,
                energy: config.energy,
                trackLength: config.trackLength,
                moods: config.moods,
                instruments: config.selectedInstruments.map((i) => `${i.name} (${i.role})`),
                instrumentalFx: config.instrumentFx,
                vocalMode: config.vocalMode,
                existingConceptToVaryFrom: config.concept || null,
              }),
            },
          ],
        }),
      });

      if (!res.ok) return fallback;
      const data = (await res.json()) as OllamaChatResponse;
      const parsed = extractJsonFromLlmText(data.message?.content ?? data.response ?? '');
      const rawSparks = Array.isArray(parsed?.sparks) ? parsed.sparks : null;
      if (!rawSparks || rawSparks.length === 0) return fallback;

      const valid = rawSparks
        .slice(0, 3)
        .map((item, idx) => {
          const obj = item as Record<string, unknown>;
          return {
            title:
              typeof obj.title === 'string' && obj.title.trim()
                ? obj.title.trim()
                : fallback[idx]?.title || `Idea ${idx + 1}`,
            concept:
              typeof obj.concept === 'string' && obj.concept.trim()
                ? obj.concept.trim()
                : fallback[idx]?.concept || '',
            vibeTag:
              typeof obj.vibeTag === 'string' && obj.vibeTag.trim()
                ? obj.vibeTag.trim()
                : fallback[idx]?.vibeTag || config.mainGenre,
          };
        })
        .filter((s) => s.concept.length > 0);

      return valid.length >= 2 ? valid : fallback;
    } catch {
      return fallback;
    } finally {
      clearTimeout(timer);
    }
  }

  async generateLyricSparks(
    config: ProducerConfig,
    goldExamples: LearnedExample[] = []
  ): Promise<LyricSparkOption[]> {
    const langTag =
      config.secondaryLanguage !== 'None' && config.secondaryLanguage !== config.primaryLanguage
        ? `${config.primaryLanguage} + ${config.secondaryLanguage}`
        : config.primaryLanguage;

    const choirCue =
      config.choirMode !== 'none' ? ` [${config.choirMode.replace('-', ' ')} choir]` : '';
    const vfxCue =
      config.vocalFx.length > 0 ? `, ${config.vocalFx.slice(0, 2).join(' + ')}` : '';
    const chopCue =
      config.vocalChops !== 'none' ? `, ${config.vocalChops.replace('-', ' ')} vocal chops` : '';

    const fallback: LyricSparkOption[] = [
      {
        title: 'Hypnotic Club Hook',
        styleTag: `${langTag} · Minimal Hook`,
        lyrics:
          config.primaryLanguage === 'Italiano'
            ? `[Pre-Drop${vfxCue}]\nSenti il battito salire\n\n[Vocal Hook${chopCue}${choirCue}]\nNel buio della notte\nFino all'alba`
            : `[Pre-Drop${vfxCue}]\nFeel the frequency rise\n\n[Vocal Hook${chopCue}${choirCue}]\nLose yourself in the night\nUntil the morning light`,
      },
      {
        title: 'Peak-Time Mantra',
        styleTag: `${langTag} · Rave Chant`,
        lyrics:
          config.primaryLanguage === 'Italiano'
            ? `[Build-up]\nOltre il limite del suono\n\n[Drop${vfxCue}${choirCue}]\nImpulso costante\nZero confini`
            : `[Build-up]\nStep inside the voltage\n\n[Drop${vfxCue}${choirCue}]\nPulse in the machine\nNo sleep, pure energy`,
      },
      {
        title: 'Atmospheric Breakdown',
        styleTag: `${langTag} · Emotional`,
        lyrics:
          config.primaryLanguage === 'Italiano'
            ? `[Breakdown${vfxCue}${choirCue}]\nOnde profonde nel silenzio\nLuce oltre l'orizzonte\n\n[Vocal Hook]\nLascia andare la mente`
            : `[Breakdown${vfxCue}${choirCue}]\nEchoes through the horizon\nAwaken the light within\n\n[Vocal Hook]\nHigher than the stars above`,
      },
    ];

    if (config.generationMode === 'instant') {
      return fallback;
    }

    const model = config.ollamaModel || OLLAMA_CONFIG.defaultModel;
    const isThinkingCapable =
      model.toLowerCase().includes('producer-pro') ||
      model.toLowerCase().includes('producer-ai') ||
      model.toLowerCase().includes('spark') ||
      model.toLowerCase().includes('qwen3') ||
      model.toLowerCase().includes('deepseek');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);

    try {
      const res = await this.fetchImpl(`${this.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          ...(isThinkingCapable ? { think: false } : {}),
          format: 'json',
          options: {
            temperature: 0.95,
            top_p: 0.92,
            repeat_penalty: 1.2,
            seed: Math.floor(Math.random() * 1_000_000),
            num_predict: 1000,
          },
          messages: [
            {
              role: 'system',
              content:
                'You are an elite electronic & reggae/dub songwriter for Suno v6 and Udio. Output ONLY valid JSON: {"options":[{"title":"2-4 words","styleTag":"2-3 words","lyrics":"multi-line club lyrics/hooks with [Verse], [Pre-Drop], [Vocal Hook], [Breakdown] metatags"}]}. Return exactly 3 COMPLETELY DIFFERENT lyric options strictly tailored to ALL user selections (genre, blend, BPM, key, groove, moods, concept, vocalStyle, choir, primaryLanguage + secondaryLanguage, vocalChops, vocalFx, instruments): 1) Minimal Hypnotic Hook/Mantra, 2) Emotional/Atmospheric Breakdown + Drop, 3) Peak-Time Rhythmic Chant. NEVER repeat the same lines across options.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                genre: config.subGenre,
                mainGenre: config.mainGenre,
                blend: config.blend.enabled
                  ? `${config.blend.secondarySubGenre} (${100 - config.blend.ratio}%)`
                  : null,
                bpm: config.bpm,
                key: config.key,
                groove: config.groove,
                energy: config.energy,
                trackLength: config.trackLength,
                moods: config.moods,
                concept: config.concept,
                vocalMode: config.vocalMode,
                vocalStyle: config.vocalStyle,
                choir: config.choirMode,
                primaryLanguage: config.primaryLanguage,
                secondaryLanguage: config.secondaryLanguage,
                vocalChops: config.vocalChops,
                vocalFx: config.vocalFx,
                instrumentalFx: config.instrumentFx,
                instruments: config.selectedInstruments.map((i) => `${i.name} (${i.role})`),
              }),
            },
          ],
        }),
      });

      if (!res.ok) return fallback;
      const data = (await res.json()) as OllamaChatResponse;
      const parsed = extractJsonFromLlmText(data.message?.content ?? data.response ?? '');
      const rawOptions = Array.isArray(parsed?.options) ? parsed.options : null;
      if (!rawOptions || rawOptions.length === 0) return fallback;

      const valid = rawOptions
        .slice(0, 3)
        .map((item, idx) => {
          const obj = item as Record<string, unknown>;
          return {
            title:
              typeof obj.title === 'string' && obj.title.trim()
                ? obj.title.trim()
                : fallback[idx]?.title || `Opzione ${idx + 1}`,
            styleTag:
              typeof obj.styleTag === 'string' && obj.styleTag.trim()
                ? obj.styleTag.trim()
                : langTag,
            lyrics:
              typeof obj.lyrics === 'string' && obj.lyrics.trim()
                ? obj.lyrics.trim()
                : fallback[idx]?.lyrics || '',
          };
        })
        .filter((o) => o.lyrics.length > 0);

      return valid.length >= 2 ? valid : fallback;
    } catch {
      return fallback;
    } finally {
      clearTimeout(timer);
    }
  }

  async suggestInstruments(config: ProducerConfig): Promise<SelectedInstrument[]> {
    const fallback = buildSmartInstrumentSelection(config);
    if (config.generationMode === 'instant') {
      return fallback;
    }

    const model = config.ollamaModel || OLLAMA_CONFIG.defaultModel;
    const isThinkingCapable =
      model.toLowerCase().includes('producer-pro') ||
      model.toLowerCase().includes('producer-ai') ||
      model.toLowerCase().includes('spark') ||
      model.toLowerCase().includes('qwen3') ||
      model.toLowerCase().includes('deepseek');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);

    try {
      const candidatePool = WORLD_INSTRUMENTS.slice(0, 120).map(
        (i) => `${i.id}:${i.name}(${i.category})`
      );
      const res = await this.fetchImpl(`${this.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          ...(isThinkingCapable ? { think: false } : {}),
          format: 'json',
          options: { temperature: 0.55, num_predict: 500 },
          messages: [
            {
              role: 'system',
              content:
                'You are an elite electronic music producer. Output ONLY valid JSON: {"instruments":[{"id":"exact-id","role":"Lead|Bass|Pad/Atmos|Arp/Pluck|Rhythm/Perc|FX/Texture|Vocal"}]}. Pick 5 to 7 instruments strictly from the provided IDs that best match genre, moods, concept, BPM, and vocalMode.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                genre: config.subGenre,
                blend: config.blend.enabled ? config.blend.secondarySubGenre : null,
                bpm: config.bpm,
                energy: config.energy,
                moods: config.moods,
                concept: config.concept,
                vocalMode: config.vocalMode,
                availableIds: candidatePool,
              }),
            },
          ],
        }),
      });

      if (!res.ok) return fallback;
      const data = (await res.json()) as OllamaChatResponse;
      const parsed = extractJsonFromLlmText(data.message?.content ?? data.response ?? '');
      const rawList = Array.isArray(parsed?.instruments) ? parsed.instruments : null;
      if (!rawList || rawList.length === 0) return fallback;

      const byId = new Map(WORLD_INSTRUMENTS.map((i) => [i.id, i]));
      const validRoles = new Set<InstrumentRole>([
        'Lead',
        'Bass',
        'Pad/Atmos',
        'Arp/Pluck',
        'Rhythm/Perc',
        'FX/Texture',
        'Vocal',
      ]);

      const picked: SelectedInstrument[] = [];
      for (const item of rawList) {
        const obj = item as Record<string, unknown>;
        const id = typeof obj.id === 'string' ? obj.id : '';
        const found = byId.get(id);
        if (!found) continue;
        const role =
          typeof obj.role === 'string' && validRoles.has(obj.role as InstrumentRole)
            ? (obj.role as InstrumentRole)
            : found.defaultRole;
        if (!picked.some((p) => p.id === found.id)) {
          picked.push({
            id: found.id,
            name: found.name,
            promptTag: found.promptTag,
            role,
          });
        }
      }

      return picked.length >= 3 ? picked.slice(0, 8) : fallback;
    } catch {
      return fallback;
    } finally {
      clearTimeout(timer);
    }
  }

  async translateSonicDna(
    query: string,
    config: ProducerConfig
  ): Promise<ProducerDnaSignature> {
    const matched = findProducerDnaByQuery(query);
    if (matched) return matched;

    const fallback: ProducerDnaSignature = {
      id: `custom-${Date.now()}`,
      artistName: query.trim() || 'Custom Reference',
      aliases: [],
      eraLabel: `${config.subGenre} Reference`,
      subGenre: config.subGenre,
      bpm: config.bpm,
      key: config.key,
      groove: config.groove,
      energy: config.energy,
      moods: config.moods.length > 0 ? config.moods : ['Dark', 'Hypnotic'],
      instrumentIds: GENRE_DATABASE[config.subGenre].suggestedInstruments,
      mixOverrides: {},
      vocalMode: config.vocalMode,
      sonicConcept: `Underground ${config.subGenre} studio production inspired by ${config.subGenre} club aesthetics, punchy drums and deep analog bassline`,
    };

    if (config.generationMode === 'instant' || !query.trim()) {
      return fallback;
    }

    const model = config.ollamaModel || OLLAMA_CONFIG.defaultModel;
    const isThinkingCapable =
      model.toLowerCase().includes('producer-pro') ||
      model.toLowerCase().includes('producer-ai') ||
      model.toLowerCase().includes('spark') ||
      model.toLowerCase().includes('qwen3') ||
      model.toLowerCase().includes('deepseek');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);

    try {
      const validSubGenres = Object.keys(GENRE_DATABASE);
      const sampleIds = WORLD_INSTRUMENTS.slice(0, 80).map((i) => i.id);
      const res = await this.fetchImpl(`${this.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          ...(isThinkingCapable ? { think: false } : {}),
          format: 'json',
          options: { temperature: 0.5, num_predict: 500 },
          messages: [
            {
              role: 'system',
              content:
                'You deconstruct a music producer or reference track into pure technical studio parameters WITHOUT EVER mentioning any artist or band names in "sonicConcept". Output ONLY valid JSON: {"subGenre":"exact subgenre from list","bpm":number,"sonicConcept":"vivid technical production description with ZERO artist names","instrumentIds":["id1","id2"]}.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                referenceQuery: query,
                validSubGenres,
                availableInstrumentIds: sampleIds,
                examples: PRODUCER_DNA_DATABASE.slice(0, 3).map((e) => ({
                  subGenre: e.subGenre,
                  bpm: e.bpm,
                  sonicConcept: e.sonicConcept,
                })),
              }),
            },
          ],
        }),
      });

      if (!res.ok) return fallback;
      const data = (await res.json()) as OllamaChatResponse;
      const parsed = extractJsonFromLlmText(data.message?.content ?? data.response ?? '');
      if (!parsed) return fallback;

      const sub =
        typeof parsed.subGenre === 'string' && parsed.subGenre in GENRE_DATABASE
          ? (parsed.subGenre as ProducerDnaSignature['subGenre'])
          : fallback.subGenre;
      const bpm =
        typeof parsed.bpm === 'number' && parsed.bpm >= 65 && parsed.bpm <= 190
          ? Math.round(parsed.bpm)
          : GENRE_DATABASE[sub].bpmRange.recommended;
      const validInstSet = new Set(WORLD_INSTRUMENTS.map((i) => i.id));
      const instIds = Array.isArray(parsed.instrumentIds)
        ? parsed.instrumentIds.map(String).filter((id) => validInstSet.has(id))
        : [];

      const rawConcept =
        typeof parsed.sonicConcept === 'string' && parsed.sonicConcept.trim()
          ? parsed.sonicConcept.trim()
          : fallback.sonicConcept;

      // Strip query artist tokens from sonicConcept just in case
      let cleanConcept = rawConcept;
      for (const tok of query.trim().split(/\s+/).filter((t) => t.length > 2)) {
        cleanConcept = cleanConcept.replace(new RegExp(`\\b${tok}\\b`, 'gi'), '').trim();
      }

      return {
        ...fallback,
        eraLabel: `AI Sonic DNA (${sub})`,
        subGenre: sub,
        bpm,
        instrumentIds: instIds.length >= 2 ? instIds : GENRE_DATABASE[sub].suggestedInstruments,
        sonicConcept: cleanConcept.replace(/\s{2,}/g, ' '),
      };
    } catch {
      return fallback;
    } finally {
      clearTimeout(timer);
    }
  }
}
