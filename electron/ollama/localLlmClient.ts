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
import { buildSoundEngineerBrief } from '../../src/data/soundEngineeringKnowledge.ts';
import { findRelevantEngineeringPresets } from '../../src/data/soundEngineerPresets.ts';
import {
  buildEvolvingMemoryBlock,
  type EngineerLesson,
} from '../../src/utils/engineerMemory.ts';
import type { AbletonChatTrackPlan } from '../ableton/abletonBridge';
import type {
  ConceptSparkOption,
  EnergyLevel,
  GeneratedPromptResult,
  GrooveFeel,
  InstrumentFxOption,
  InstrumentRole,
  IntroStyle,
  KeyOption,
  LearnedExample,
  LyricSparkOption,
  MixMasteringState,
  MoodOption,
  ProducerConfig,
  SelectedInstrument,
  StemLayerTarget,
  SubGenre,
  TrackLength,
  VocalMode,
} from '../../src/types/producer';

export interface ProducerChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ProducerChatResult {
  reply: string;
  rackPatch?: {
    mainGenre?: ProducerConfig['mainGenre'];
    subGenre?: SubGenre;
    bpm?: number;
    key?: KeyOption;
    energy?: EnergyLevel;
    groove?: GrooveFeel;
    moods?: MoodOption[];
    concept?: string;
    vocalMode?: VocalMode;
    introStyle?: IntroStyle;
    trackLength?: TrackLength;
    stemTarget?: StemLayerTarget;
    selectedInstruments?: SelectedInstrument[];
    instrumentFx?: InstrumentFxOption[];
    mixMastering?: MixMasteringState;
  };
  generatePrompt?: boolean;
  awaitingConfirmation?: boolean;
  abletonTracks?: AbletonChatTrackPlan[];
}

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

function resolveSubGenreFromInput(
  rawSubGenre: unknown,
  userMessage: string
): SubGenre | undefined {
  const allSubs = Object.keys(GENRE_DATABASE) as SubGenre[];
  const sortedSubs = [...allSubs].sort((a, b) => b.length - a.length);

  if (typeof rawSubGenre === 'string' && rawSubGenre.trim()) {
    const q = rawSubGenre.trim().toLowerCase();
    const exact = sortedSubs.find((s) => s.toLowerCase() === q);
    if (exact) return exact;
    const partial = sortedSubs.find((s) => s.toLowerCase().includes(q) || q.includes(s.toLowerCase()));
    if (partial) return partial;
  }

  const msgLower = userMessage.toLowerCase();
  const fromMsg = sortedSubs.find((s) => msgLower.includes(s.toLowerCase()));
  if (fromMsg) return fromMsg;

  if (/\bpsytrance\b/i.test(msgLower)) return 'Psytrance (Full-On)';
  if (/\bacid techno\b/i.test(msgLower)) return 'Acid Techno';
  if (/\bdeep house\b/i.test(msgLower)) return 'Deep House';
  if (/\bafro house\b/i.test(msgLower)) return 'Afro House';
  if (/\btech house\b/i.test(msgLower)) return 'Tech House';
  if (/\bdub techno\b/i.test(msgLower)) return 'Dub Techno';
  if (/\bminimal\b/i.test(msgLower)) return 'Minimal Techno';
  if (/\btechno\b/i.test(msgLower)) return 'Peak-Time / Driving Techno';
  if (/\bhouse\b/i.test(msgLower)) return 'Chicago / Classic House';
  if (/\btrance\b/i.test(msgLower)) return 'Uplifting Trance';
  if (/\bdub\b/i.test(msgLower)) return 'Classic Roots Dub';
  return undefined;
}

function buildGenreFxAndMix(
  subGenre: SubGenre,
  baseMix: MixMasteringState
): { instrumentFx: InstrumentFxOption[]; mixMastering: MixMasteringState } {
  const mainGenre = GENRE_DATABASE[subGenre].mainGenre;
  const mix: MixMasteringState = structuredClone(baseMix);
  mix.subMono = { enabled: true, value: 'Mono <120Hz' };

  if (subGenre.toLowerCase().includes('dub') || mainGenre === 'Dub') {
    mix.sidechain = { enabled: true, value: 'Offbeat Dub Duck' };
    mix.reverbEngine = { enabled: true, value: 'Spring Dub Tank' };
    mix.delayMatrix = { enabled: true, value: 'Dub Feedback Oscillation' };
    return {
      instrumentFx: ['Dub Spring Tank', 'Tape Wobble', 'Ping-Pong Delay'],
      mixMastering: mix,
    };
  }
  if (subGenre === 'Melodic Techno' || subGenre === 'Progressive House' || mainGenre === 'Trance') {
    mix.sidechain = { enabled: true, value: 'Classic 4/4 Pump' };
    mix.reverbEngine = { enabled: true, value: 'Massive Shimmer Hall' };
    mix.delayMatrix = { enabled: true, value: 'Dotted-8th Ping-Pong' };
    return {
      instrumentFx: ['Filter Sweep / LFO', 'Shimmer Wash', 'Ping-Pong Delay'],
      mixMastering: mix,
    };
  }
  if (mainGenre === 'Techno') {
    mix.sidechain = { enabled: true, value: 'Classic 4/4 Pump' };
    mix.kickCharacter = { enabled: true, value: 'Punchy 909' };
    mix.reverbEngine = { enabled: true, value: 'Tight Club Room' };
    return {
      instrumentFx: ['Filter Sweep / LFO', 'Sidechain Gate', 'Acid Resonance'],
      mixMastering: mix,
    };
  }
  mix.sidechain = { enabled: true, value: 'Subtle Glue' };
  mix.reverbEngine = { enabled: true, value: 'Vintage Plate' };
  return {
    instrumentFx: ['Chorus Analog Ensemble', 'Filter Sweep / LFO'],
    mixMastering: mix,
  };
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
            temperature: 0.68,
            top_p: 0.9,
            repeat_penalty: 1.15,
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

      const rawTitle =
        typeof parsed.trackTitle === 'string' ? parsed.trackTitle.trim() : '';
      const isBadTitle =
        !rawTitle ||
        rawTitle.length < 3 ||
        rawTitle.length > 48 ||
        /\b(untitled|track\s*\d*|prompt|session|studio|example|template|suno|udio)\b/i.test(rawTitle) ||
        rawTitle.toLowerCase() === config.subGenre.toLowerCase() ||
        rawTitle.toLowerCase() === config.mainGenre.toLowerCase();
      const trackTitle = isBadTitle ? fallback.trackTitle : rawTitle;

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
    _goldExamples: LearnedExample[] = [],
    avoidConcepts: string[] = []
  ): Promise<ConceptSparkOption[]> {
    const venues = [
      'subterranean concrete bunker at 4AM',
      'rain-soaked Tokyo rooftop overlooking neon highways',
      'open-air Mediterranean cliffside at golden hour',
      '1970s Kingston analog dub console room',
      'fog-drenched industrial turbine hall with strobes',
      'desert canyon ritual under starlight',
      'late-night London basement sound system session',
      'minimalist monochrome gallery after midnight',
      'orbital deep-space radio transmission',
      'bioluminescent forest clearing at midnight',
      'vintage Detroit loft packed with modular racks',
      'sunrise beach terrace with warm ocean breeze',
    ];
    const textures = [
      'analog tape saturation and sweeping resonant filters',
      'hypnotic modular arpeggios and crisp swung percussion',
      'cavernous spring reverb splashes and deep sub pressure',
      'detuned supersaw swells and emotional minor chord progressions',
      'raw 909 drum machine punch and squelchy 303 acid lines',
      'organic hand percussion layered with warm Rhodes chords',
    ];
    const pick = <T>(arr: T[], offset: number) =>
      arr[(Math.floor(Math.random() * arr.length) + offset) % arr.length];

    const fallback: ConceptSparkOption[] = [0, 1, 2].map((idx) => {
      const v = pick(venues, idx * 3);
      const t = pick(textures, idx * 2);
      const mood = config.moods[idx % Math.max(1, config.moods.length)] || config.energy;
      return {
        title: `${mood} ${config.mainGenre} #${Math.floor(Math.random() * 90 + 10)}`,
        concept: `${config.subGenre} (${config.bpm} BPM) set in a ${v}, driven by ${t}.`,
        vibeTag: `${mood} · ${config.energy}`,
      };
    });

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
      const creativeSeed = Math.floor(Math.random() * 1_000_000);
      const lensA = pick(venues, 0);
      const lensB = pick(venues, 4);
      const lensC = pick(venues, 7);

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
            temperature: 0.98,
            top_p: 0.94,
            repeat_penalty: 1.25,
            seed: creativeSeed,
            num_predict: 750,
          },
          messages: [
            {
              role: 'system',
              content:
                'You are an elite electronic & reggae/dub producer. Output ONLY valid JSON: {"sparks":[{"title":"2-4 evocative words","concept":"1 vivid original sentence describing atmosphere, sonic narrative, and instrumentation","vibeTag":"2 words"}]}. CRITICAL: Invent 3 BRAND-NEW, completely different concepts using the 3 suggested creativeLenses and userSelections. NEVER copy, reuse, or paraphrase anything from "avoidRepeating".',
            },
            {
              role: 'user',
              content: JSON.stringify({
                creativeSeed,
                creativeLenses: [lensA, lensB, lensC],
                userSelections: {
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
                },
                avoidRepeating: avoidConcepts.slice(-9),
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
      const creativeSeed = Math.floor(Math.random() * 1_000_000);
      const shuffled = [...WORLD_INSTRUMENTS].sort(() => Math.random() - 0.5);
      const candidatePool = shuffled
        .slice(0, 150)
        .map((i) => `${i.id}:${i.name}(${i.category})`);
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
            temperature: 0.94,
            top_p: 0.95,
            repeat_penalty: 1.2,
            seed: creativeSeed,
            num_predict: 550,
          },
          messages: [
            {
              role: 'system',
              content:
                'You are an elite, highly creative electronic music producer. Output ONLY valid JSON: {"instruments":[{"id":"exact-id","role":"Lead|Bass|Pad/Atmos|Arp/Pluck|Rhythm/Perc|FX/Texture|Vocal"}]}. Pick 5 to 7 instruments strictly from the provided IDs that best match genre, blend, moods, concept, BPM, energy, and vocalMode. CREATIVITY RULE: Explore fresh, unexpected timbral pairings across synths, drums, world/ethnic, orchestral, and FX textures, and avoid repeating currentlySelectedIds unless strictly essential.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                creativeSeed,
                genre: config.subGenre,
                blend: config.blend.enabled ? config.blend.secondarySubGenre : null,
                bpm: config.bpm,
                energy: config.energy,
                moods: config.moods,
                concept: config.concept,
                vocalMode: config.vocalMode,
                choirMode: config.choirMode,
                currentlySelectedIds: config.selectedInstruments.map((i) => i.id),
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

  async chatWithProducer(
    messages: ProducerChatMessage[],
    config: ProducerConfig,
    abletonConnected: boolean,
    engineerLessons: EngineerLesson[] = []
  ): Promise<ProducerChatResult> {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    if (config.generationMode === 'instant') {
      return {
        reply:
          'Sei in modalità Instant: passa a Ollama AI nell’header per chattare con il tuo modello locale (`producer-ai` / `producer-pro`) e fargli controllare Rack, Suno e Ableton.',
      };
    }

    const model = config.ollamaModel || OLLAMA_CONFIG.defaultModel;
    const isThinkingCapable =
      model.toLowerCase().includes('producer-pro') ||
      model.toLowerCase().includes('producer-ai') ||
      model.toLowerCase().includes('spark') ||
      model.toLowerCase().includes('qwen3') ||
      model.toLowerCase().includes('deepseek');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50_000);

    try {
      const validSubGenres = Object.keys(GENRE_DATABASE);
      const ragPresets = findRelevantEngineeringPresets(lastUser, config, 3);
      const ragBlock = ragPresets
        .map(
          (p) =>
            `- ${p.title} (${p.source}): ${p.summary} | Devices: ${p.abletonChain
              .map((c) => `${c.device} [${c.settings}]`)
              .join('; ')}`
        )
        .join('\n');
      const memoryBlock = buildEvolvingMemoryBlock(engineerLessons, config);

      const isConfirmation =
        /^(ok|okay|si|sì|conferma|confermo|procedi|vai|genera|generalo|fallo|va bene|perfetto|esegui|confirm|go|yes|proceed|do it)(\b|[!.,\s]*$)/i.test(
          lastUser.trim()
        );

      if (isConfirmation) {
        return {
          reply: `Perfetto! Genero subito il prompt per Suno con le selezioni attuali (${config.subGenre}, ${config.bpm} BPM, ${config.key}).`,
          generatePrompt: true,
        };
      }

      const hasActionVerb =
        /\b(crea|fai|fammi|fammelo|dammi|voglio|vorrei|puoi|imposta|setta|cambia|metti|genera|prepara|aggiungi|costruisci|inserisci|manda|invia|applica|produci|scrivi|inventa|seleziona|scegli|build|create|add|make|set|generate|send|give)(mi|ci|lo|la|li|le|ne)?\b/i.test(
          lastUser
        );
      const wantsAbleton =
        hasActionVerb &&
        /\b(ableton|traccia|tracce|track|tracks|midi|clip|automazion|automation|operator|wavetable|drift|drum rack|simpler|auto filter|catena|chain)\b/i.test(
          lastUser
        );
      const wantsGenerateIntent =
        hasActionVerb &&
        (/\b(prompt|traccia|brano|canzone|pezzo|idea|tema|strument[oi]?|suno|udio|stem|drop|intro)\b/i.test(
          lastUser
        ) ||
          /\b(in autonomia)\b/i.test(lastUser));
      const wantsRackOrPrompt =
        wantsGenerateIntent ||
        (hasActionVerb &&
          /\b(rack|suno|udio|prompt|stem|bpm|genere|subgenre|key|tonalit|energy|kick|bassline|lead|pad|vocal|fx|dub|techno|house|trance)\b/i.test(
            lastUser
          ));
      const isActionMode = wantsAbleton || wantsRackOrPrompt;

      if (!isActionMode) {
        const chatSystemPrompt = `${isThinkingCapable ? '/no_think\n' : ''}You are Producer AI, a friendly, world-class electronic music producer, sound engineer, and Ableton Live specialist inside Producer Electro.
Current studio context: ${config.subGenre} @ ${config.bpm} BPM in ${config.key}.
${buildSoundEngineerBrief(config.bpm)}
${memoryBlock ? `\n${memoryBlock}\n` : ''}
Respond naturally, concisely, and directly in the user's language (Italian if they write in Italian).
- If they greet you (e.g. "ciao", "hey"), greet them warmly as their studio partner and ask what track or mix you're working on.
- If they ask a question about mixing, mastering, sound design, Ableton, or Suno, give a clear, practical answer with exact Hz/dB/ms values when helpful.
- NEVER output JSON, code blocks, or Ableton track plans unless explicitly asked to create tracks.`;

        const chatRes = await this.fetchImpl(`${this.endpoint}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            model,
            stream: false,
            ...(isThinkingCapable ? { think: false } : {}),
            options: { temperature: 0.7, num_predict: 500 },
            messages: [
              { role: 'system', content: chatSystemPrompt },
              ...messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
            ],
          }),
        });

        if (!chatRes.ok) {
          return {
            reply: `Ollama non ha risposto (HTTP ${chatRes.status}). Verifica che Ollama sia avviato con il modello ${model}.`,
          };
        }
        const chatData = (await chatRes.json()) as OllamaChatResponse;
        const rawReply = (chatData.message?.content ?? chatData.response ?? '').trim();
        const maybeJson = extractJsonFromLlmText(rawReply);
        const cleanReply =
          maybeJson && typeof maybeJson.reply === 'string' && maybeJson.reply.trim()
            ? maybeJson.reply.trim()
            : rawReply || 'Ciao! Dimmi pure su cosa stiamo lavorando in studio.';
        return { reply: cleanReply };
      }

      const sampleInstruments = [...WORLD_INSTRUMENTS]
        .sort(() => Math.random() - 0.5)
        .slice(0, 60)
        .map((i) => `${i.id}(${i.defaultRole})`)
        .join(', ');

      const systemPrompt = `${isThinkingCapable ? '/no_think\n' : ''}You are Producer AI, an elite electronic music producer, sound designer, and Ableton Live engineer inside Producer Electro.
You reply in the user's language (Italian if user writes Italian) AND you autonomously operate the software on the user's behalf:
1. The Studio Rack: you can set "subGenre", "bpm", "key", "energy", "groove", "moods" (2-4 moods), "concept" (invent a vivid original track theme/idea), "vocalMode" ("instrumental"|"hooks"|"full-lyrics"), "introStyle" ("auto"|"ambient-drone"|"melodic-arp"|"stripped-perc"|"acid-modular"|"dub-vinyl"|"vocal-whisper"|"cold-drop"), "trackLength" ("teaser"|"radio"|"club"|"extended"), "stemTarget", and "instrumentIds" (5-7 IDs from Sample Instruments, or set "autoSelectInstruments": true).
2. Confirmation before generating: when the user asks to create/configure a track or prompt, fill rackPatch autonomously (genre, BPM, key, moods, creative concept, instruments, introStyle), set "generatePrompt": false, and ask the user in "reply" to review the selected Rack settings and confirm before generating the final Suno prompt!
3. Ableton Live tracks with native instruments ("Drum Rack", "Operator", "Wavetable", "Drift", "Simpler"), native audio effects ("Auto Filter", "EQ Eight", "Echo", "Reverb", "Saturator", "Compressor", "Glue Compressor", "Utility"), MIDI roles ("drums"|"bass"|"pad"|"arp"), and clip automations (curve: "ramp-up"|"ramp-down"|"lfo-pulse", e.g. Auto Filter Frequency sweep or Echo Feedback).

CURRENT STUDIO STATE:
- Genre: ${config.subGenre} (${config.bpm} BPM, ${config.key}, Energy: ${config.energy})
- Stem Target: ${config.stemTarget ?? 'full'}
- Ableton Live Connected: ${abletonConnected}
- Valid SubGenres: ${validSubGenres.join(', ')}
- Sample Instrument IDs: ${sampleInstruments}

${buildSoundEngineerBrief(config.bpm)}

RETRIEVED STUDIO & HUGGINGFACE PRESETS (use exact Hz/dB/ms/ratio values when advising or building chains):
${ragBlock}

${memoryBlock}

Return ONLY valid JSON:
{
  "reply": "string (1-2 short sentences confirming what you configured on the Rack and that the prompt has been sent to the Output Console — NEVER write the full Suno Style Prompt or Lyrics inside reply!)",
  "rackPatch": {
    "subGenre": "optional exact subgenre",
    "bpm": 128,
    "key": "optional key",
    "energy": "Low|Medium|High|Peak|Explosive",
    "groove": "Straight 4/4|Swung 16ths|Rolling 16th|Half-Time Dub|Broken / Syncopated",
    "moods": ["Hypnotic", "Dark"],
    "concept": "vivid 1-sentence creative track theme",
    "vocalMode": "instrumental|hooks|full-lyrics",
    "introStyle": "auto|ambient-drone|melodic-arp|stripped-perc|acid-modular|dub-vinyl|vocal-whisper|cold-drop",
    "trackLength": "teaser|radio|club|extended",
    "stemTarget": "full|kick-sub|drums-perc|bassline|lead-arp|pad-atmos|vocals|fx-risers",
    "instrumentIds": ["optional-id-1", "optional-id-2"],
    "autoSelectInstruments": true
  },
  "generatePrompt": boolean,
  "abletonTracks": [
    {
      "trackName": "string",
      "nativeInstrument": "Operator|Wavetable|Drift|Drum Rack|Simpler",
      "midiRole": "drums|bass|pad|arp",
      "effects": ["Auto Filter"],
      "automations": [{ "deviceName": "Auto Filter", "parameterName": "Frequency", "curve": "ramp-up", "startValue": 0.15, "endValue": 0.9, "lengthBeats": 16 }]
    }
  ]
}
If the user is only asking a question without asking to change settings or build tracks, omit rackPatch/abletonTracks or leave them empty and set generatePrompt: false.`;

      const res = await this.fetchImpl(`${this.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          ...(isThinkingCapable ? { think: false } : {}),
          format: 'json',
          options: { temperature: 0.65, num_predict: 900 },
          messages: [
            { role: 'system', content: systemPrompt },
            ...messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      });

      if (!res.ok) {
        return {
          reply: `Ollama non ha risposto (HTTP ${res.status}). Verifica che Ollama sia avviato con il modello ${model}.`,
        };
      }

      const data = (await res.json()) as OllamaChatResponse;
      const rawText = data.message?.content ?? data.response ?? '';
      const parsed = extractJsonFromLlmText(rawText);

      if (!parsed) {
        if (wantsGenerateIntent) {
          const detectedSub = resolveSubGenreFromInput(undefined, lastUser) ?? config.subGenre;
          const spec = GENRE_DATABASE[detectedSub];
          const fxAndMix = buildGenreFxAndMix(detectedSub, config.mixMastering);
          const merged: ProducerConfig = {
            ...config,
            mainGenre: spec.mainGenre,
            subGenre: detectedSub,
            bpm: spec.bpmRange.recommended,
            key: spec.defaultKey,
            groove: spec.defaultGroove,
            moods: [...spec.suggestedMoods.slice(0, 3)],
            instrumentFx: fxAndMix.instrumentFx,
            mixMastering: fxAndMix.mixMastering,
            introStyle: 'auto',
          };
          const fallbackPatch: ProducerChatResult['rackPatch'] = {
            mainGenre: spec.mainGenre,
            subGenre: detectedSub,
            bpm: spec.bpmRange.recommended,
            key: spec.defaultKey,
            groove: spec.defaultGroove,
            moods: [...spec.suggestedMoods.slice(0, 3)],
            selectedInstruments: buildSmartInstrumentSelection(merged),
            instrumentFx: fxAndMix.instrumentFx,
            mixMastering: fxAndMix.mixMastering,
            introStyle: 'auto',
            concept: `${detectedSub} late-night studio session with ${spec.soundDesignDNA}`,
          };
          return {
            reply: `Ho selezionato ${detectedSub} (${spec.bpmRange.recommended} BPM, ${spec.defaultKey}), scelto gli strumenti, impostato FX/Mix e tema. Controlla le selezioni nei tab e scrivimi "conferma" (o clicca il tasto qui sotto) per generare il prompt finale per Suno!`,
            rackPatch: fallbackPatch,
            generatePrompt: false,
            awaitingConfirmation: true,
          };
        }
        return {
          reply: rawText.trim() || `Richiesta ricevuta ("${lastUser.slice(0, 60)}"), ma il modello non ha restuito JSON valido.`,
        };
      }

      const reply =
        typeof parsed.reply === 'string' && parsed.reply.trim()
          ? parsed.reply.trim()
          : 'Operazione completata.';

      const rawPatch =
        parsed.rackPatch && typeof parsed.rackPatch === 'object'
          ? (parsed.rackPatch as Record<string, unknown>)
          : null;

      const rackPatch: ProducerChatResult['rackPatch'] = rawPatch || wantsGenerateIntent ? {} : undefined;
      if (rackPatch) {
        const shouldGenerate = Boolean(parsed.generatePrompt) || wantsGenerateIntent;
        const resolvedSub = resolveSubGenreFromInput(rawPatch?.subGenre, lastUser);
        if (resolvedSub) {
          const spec = GENRE_DATABASE[resolvedSub];
          rackPatch.subGenre = resolvedSub;
          rackPatch.mainGenre = spec.mainGenre;
          if (typeof rawPatch?.bpm !== 'number') {
            rackPatch.bpm = spec.bpmRange.recommended;
          }
          if (typeof rawPatch?.key !== 'string' || !rawPatch.key.trim()) {
            rackPatch.key = spec.defaultKey;
          }
          if (typeof rawPatch?.groove !== 'string') {
            rackPatch.groove = spec.defaultGroove;
          }
        }

        if (rawPatch) {
          if (typeof rawPatch.bpm === 'number' && rawPatch.bpm >= 65 && rawPatch.bpm <= 190) {
            rackPatch.bpm = Math.round(rawPatch.bpm);
          }
          if (typeof rawPatch.key === 'string' && rawPatch.key.trim()) {
            rackPatch.key = rawPatch.key.trim() as KeyOption;
          }
          if (
            typeof rawPatch.energy === 'string' &&
            ['Low', 'Medium', 'High', 'Peak', 'Explosive'].includes(rawPatch.energy)
          ) {
            rackPatch.energy = rawPatch.energy as EnergyLevel;
          }
          if (
            typeof rawPatch.groove === 'string' &&
            ['Straight 4/4', 'Swung 16ths', 'Rolling 16th', 'Half-Time Dub', 'Broken / Syncopated'].includes(
              rawPatch.groove
            )
          ) {
            rackPatch.groove = rawPatch.groove as GrooveFeel;
          }
          if (Array.isArray(rawPatch.moods)) {
            const validMoods = rawPatch.moods
              .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
              .slice(0, 4) as MoodOption[];
            if (validMoods.length > 0) rackPatch.moods = validMoods;
          }
          if (typeof rawPatch.concept === 'string' && rawPatch.concept.trim()) {
            rackPatch.concept = rawPatch.concept.trim();
          }
          if (
            typeof rawPatch.vocalMode === 'string' &&
            ['instrumental', 'hooks', 'full-lyrics'].includes(rawPatch.vocalMode)
          ) {
            rackPatch.vocalMode = rawPatch.vocalMode as VocalMode;
          }
          if (
            typeof rawPatch.introStyle === 'string' &&
            [
              'auto',
              'ambient-drone',
              'melodic-arp',
              'stripped-perc',
              'acid-modular',
              'dub-vinyl',
              'vocal-whisper',
              'cold-drop',
            ].includes(rawPatch.introStyle)
          ) {
            rackPatch.introStyle = rawPatch.introStyle as IntroStyle;
          }
          if (
            typeof rawPatch.trackLength === 'string' &&
            ['teaser', 'radio', 'club', 'extended'].includes(rawPatch.trackLength)
          ) {
            rackPatch.trackLength = rawPatch.trackLength as TrackLength;
          }
          if (
            typeof rawPatch.stemTarget === 'string' &&
            ['full', 'kick-sub', 'drums-perc', 'bassline', 'lead-arp', 'pad-atmos', 'vocals', 'fx-risers'].includes(
              rawPatch.stemTarget
            )
          ) {
            rackPatch.stemTarget = rawPatch.stemTarget as StemLayerTarget;
          }
          if (Array.isArray(rawPatch.instrumentIds)) {
            const picked = rawPatch.instrumentIds
              .map((id) => WORLD_INSTRUMENTS.find((w) => w.id === String(id)))
              .filter((w): w is (typeof WORLD_INSTRUMENTS)[number] => Boolean(w))
              .slice(0, 8)
              .map((w) => ({
                id: w.id,
                name: w.name,
                promptTag: w.promptTag,
                role: w.defaultRole,
              }));
            if (picked.length > 0) {
              rackPatch.selectedInstruments = picked;
            }
          }
        }

        if (!rackPatch.vocalMode) {
          if (/\b(vocal|vocals|voce|cantat|lyrics|testo)\b/i.test(lastUser)) {
            rackPatch.vocalMode = 'hooks';
          } else if (/\b(strumental|instrumental|senza voce)\b/i.test(lastUser)) {
            rackPatch.vocalMode = 'instrumental';
          }
        }

        const effectiveSub = rackPatch.subGenre ?? config.subGenre;
        if (shouldGenerate || resolvedSub) {
          const fxAndMix = buildGenreFxAndMix(effectiveSub, config.mixMastering);
          rackPatch.instrumentFx = fxAndMix.instrumentFx;
          rackPatch.mixMastering = fxAndMix.mixMastering;
        }

        const mergedForSelection: ProducerConfig = {
          ...config,
          ...rackPatch,
        };

        if (
          (shouldGenerate || resolvedSub) &&
          (!rackPatch.selectedInstruments || rackPatch.selectedInstruments.length === 0)
        ) {
          rackPatch.selectedInstruments = buildSmartInstrumentSelection(mergedForSelection);
        }
        if ((shouldGenerate || resolvedSub) && !rackPatch.moods) {
          rackPatch.moods = [...GENRE_DATABASE[effectiveSub].suggestedMoods.slice(0, 3)];
        }
        if (shouldGenerate && !rackPatch.concept) {
          const spec = GENRE_DATABASE[effectiveSub];
          rackPatch.concept = `${effectiveSub} late-night studio session with ${spec.soundDesignDNA}`;
        }
        if (shouldGenerate && !rackPatch.introStyle) {
          rackPatch.introStyle = 'auto';
        }
      }

      const abletonTracks: AbletonChatTrackPlan[] = Array.isArray(parsed.abletonTracks)
        ? parsed.abletonTracks
            .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
            .slice(0, 8)
            .map((t) => ({
              trackName: typeof t.trackName === 'string' ? t.trackName : 'PE Track',
              nativeInstrument:
                typeof t.nativeInstrument === 'string' ? t.nativeInstrument : 'Operator',
              midiRole:
                t.midiRole === 'drums' ||
                t.midiRole === 'bass' ||
                t.midiRole === 'pad' ||
                t.midiRole === 'arp'
                  ? t.midiRole
                  : 'arp',
              effects: Array.isArray(t.effects) ? t.effects.map(String).slice(0, 5) : [],
              automations: Array.isArray(t.automations)
                ? (t.automations as AbletonChatTrackPlan['automations'])
                : [],
            }))
        : [];

      const awaitingConfirmation = Boolean(
        (wantsGenerateIntent || parsed.generatePrompt) && !isConfirmation
      );
      const finalReply =
        awaitingConfirmation && !/conferm|controll|verifica|check/i.test(reply)
          ? `${reply} Controlla le selezioni sul Rack e dimmi "conferma" (o clicca il pulsante qui sotto) per generare il prompt finale.`
          : reply;

      return {
        reply: finalReply,
        rackPatch: rackPatch && Object.keys(rackPatch).length > 0 ? rackPatch : undefined,
        generatePrompt: false,
        awaitingConfirmation,
        abletonTracks: wantsAbleton && abletonTracks.length > 0 ? abletonTracks : undefined,
      };
    } catch {
      return {
        reply: 'Errore di comunicazione con Ollama. Assicurati che il motore locale sia avviato.',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
