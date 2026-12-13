import { GENRE_DATABASE } from '../data/genres.ts';
import { WORLD_INSTRUMENTS } from '../data/instruments.ts';
import { findRelevantTopHitBlueprints } from '../data/topHitsDatabase.ts';
import type {
  EpReleasePack,
  GeneratedPromptResult,
  GenreSpec,
  IntroStyle,
  LanguageOption,
  MainGenre,
  MixMasteringState,
  ProducerConfig,
  SelectedInstrument,
  StemLayerTarget,
  SunoAdvancedSettings,
  TrackLength,
} from '../types/producer';

export interface StemLayerSpec {
  id: StemLayerTarget;
  label: string;
  styleTag: string;
  autoExclude: string;
}

export const STEM_LAYER_SPECS: Record<StemLayerTarget, StemLayerSpec> = {
  full: {
    id: 'full',
    label: 'Full Mix',
    styleTag: '',
    autoExclude: '',
  },
  'kick-sub': {
    id: 'kick-sub',
    label: 'Kick & Sub',
    styleTag: 'ISOLATED STEM: punchy club kick drum and mono sub-bass only, dry low-end loop',
    autoExclude: 'melody, synth lead, chords, pads, arpeggios, vocals, hi-hats, crash cymbals, reverb wash',
  },
  'drums-perc': {
    id: 'drums-perc',
    label: 'Drums & Perc',
    styleTag: 'ISOLATED STEM: crisp top drums, hi-hats, claps, snares and percussion groove only, no bass',
    autoExclude: 'kick drum, sub-bass, bassline, synth lead, pads, chords, vocals',
  },
  bassline: {
    id: 'bassline',
    label: 'Bassline',
    styleTag: 'ISOLATED STEM: driving bassline synth groove only, clean low-mid focus, no drums',
    autoExclude: 'kick drum, drums, hi-hats, percussion, vocals, pads, synth lead',
  },
  'lead-arp': {
    id: 'lead-arp',
    label: 'Lead / Arp',
    styleTag: 'ISOLATED STEM: main synth lead and arpeggio hook only, no drums or bass',
    autoExclude: 'kick drum, drums, percussion, sub-bass, bassline, vocals',
  },
  'pad-atmos': {
    id: 'pad-atmos',
    label: 'Pad / Atmos',
    styleTag: 'ISOLATED STEM: lush atmospheric pads, evolving textures and harmonic wash only, beatless',
    autoExclude: 'kick drum, drums, percussion, bassline, vocals, sharp lead',
  },
  vocals: {
    id: 'vocals',
    label: 'Vocals / Choir',
    styleTag: 'ISOLATED STEM: isolated acapella vocal hooks, chops and choir harmonies only, no beat',
    autoExclude: 'kick drum, drums, percussion, bassline, synth lead, full mix',
  },
  'fx-risers': {
    id: 'fx-risers',
    label: 'FX & Risers',
    styleTag: 'ISOLATED STEM: tension risers, white noise sweeps, impacts and dub FX transitions only',
    autoExclude: 'kick drum, drums, bassline, melody, vocals, full beat',
  },
};

export const DEFAULT_SUNO_SETTINGS: SunoAdvancedSettings = {
  vocalGender: 'auto',
  durationSec: null,
  maxMode: true,
  weirdness: 25,
  styleInfluence: 70,
  variety: 15,
  personalize: false,
};

export const TRACK_LENGTH_DEFAULT_SEC: Record<TrackLength, number> = {
  teaser: 90,
  radio: 180,
  club: 330,
  extended: 480,
};

export function getSunoSettings(config: ProducerConfig): SunoAdvancedSettings {
  return {
    ...DEFAULT_SUNO_SETTINGS,
    ...(config.sunoSettings ?? {}),
  };
}

export function getEffectiveDurationSec(config: ProducerConfig): number {
  const suno = getSunoSettings(config);
  return suno.durationSec ?? TRACK_LENGTH_DEFAULT_SEC[config.trackLength];
}

export function formatDurationMmSs(totalSec: number): string {
  const clamped = Math.max(30, Math.round(totalSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function suggestSunoSettings(config: ProducerConfig): SunoAdvancedSettings {
  const current = getSunoSettings(config);
  const sub = config.subGenre.toLowerCase();
  const isExperimental =
    sub.includes('psy') ||
    sub.includes('industrial') ||
    sub.includes('acid') ||
    sub.includes('space') ||
    sub.includes('hi-tech') ||
    config.moods.some((m) => m === 'Psychedelic' || m === 'Trippy' || m === 'Eerie' || m === 'Cybernetic');

  const isDubOrAmbient = config.mainGenre === 'Dub' || sub.includes('ambient') || sub.includes('dub techno');

  const weirdness = isExperimental ? 62 : isDubOrAmbient ? 45 : 24;
  const styleInfluence = isExperimental ? 55 : isDubOrAmbient ? 65 : 78;
  const variety = isExperimental ? 35 : isDubOrAmbient ? 25 : 12;

  return {
    ...current,
    maxMode: true,
    weirdness,
    styleInfluence,
    variety,
  };
}

export interface BlendedGenreSpec {
  title: string;
  weightedBpm: number;
  grooveSignature: string;
  kickBassRelation: string;
  soundDesignDNA: string;
  mixProfile: string;
  isBlended: boolean;
}

export function blendGenres(
  primary: GenreSpec,
  secondary: GenreSpec,
  primaryPercent: number
): BlendedGenreSpec {
  const clamped = Math.max(10, Math.min(90, primaryPercent));
  const w = clamped / 100;
  const weightedBpm = Math.round(
    primary.bpmRange.recommended * w + secondary.bpmRange.recommended * (1 - w)
  );

  return {
    title: `${primary.subGenre} (${clamped}%) x ${secondary.subGenre} (${100 - clamped}%) Hybrid`,
    weightedBpm,
    grooveSignature: `${primary.grooveSignature}, infused with ${secondary.grooveSignature}`,
    kickBassRelation: primary.kickBassRelation,
    soundDesignDNA: `${primary.soundDesignDNA}, layered with ${secondary.soundDesignDNA}`,
    mixProfile: `${primary.mixProfile}, ${secondary.mixProfile}`,
    isBlended: true,
  };
}

export function fitToCharBudget(parts: string[], maxChars: number): string {
  const cleaned = parts.map((p) => p.trim()).filter(Boolean);
  if (cleaned.length === 0) return '';

  const accepted: string[] = [];
  for (const part of cleaned) {
    const candidate = accepted.length === 0 ? part : `${accepted.join(', ')}, ${part}`;
    if (candidate.length <= maxChars) {
      accepted.push(part);
    } else if (accepted.length === 0) {
      // Trim cleanly at word boundary if even the first part exceeds maxChars
      const sliced = part.slice(0, maxChars);
      const lastSpace = sliced.lastIndexOf(' ');
      return (lastSpace > 10 ? sliced.slice(0, lastSpace) : sliced).trim();
    }
  }
  return accepted.join(', ');
}

export function collectActiveMixTags(mix: MixMasteringState): string[] {
  const tags: string[] = [];
  if (mix.kickCharacter.enabled) tags.push(`${mix.kickCharacter.value} kick`);
  if (mix.bassTexture.enabled) tags.push(`${mix.bassTexture.value} bass`);
  if (mix.sidechain.enabled) tags.push(`${mix.sidechain.value} sidechain`);
  if (mix.subMono.enabled) tags.push(`sub ${mix.subMono.value}`);
  if (mix.stereoWidth.enabled) tags.push(`${mix.stereoWidth.value} stereo`);
  if (mix.midSide?.enabled) tags.push(`${mix.midSide.value} M/S`);
  if (mix.reverbEngine.enabled) tags.push(`${mix.reverbEngine.value} reverb`);
  if (mix.delayMatrix.enabled) tags.push(`${mix.delayMatrix.value} delay`);
  if (mix.busCompression.enabled) tags.push(`${mix.busCompression.value} compression`);
  if (mix.transientShaper?.enabled) tags.push(`${mix.transientShaper.value} transients`);
  if (mix.saturation.enabled) tags.push(`${mix.saturation.value} saturation`);
  if (mix.spectralTilt.enabled) tags.push(`${mix.spectralTilt.value} EQ`);
  if (mix.loudnessTarget.enabled) tags.push(`mastered ${mix.loudnessTarget.value}`);
  if (mix.headroomCeiling?.enabled) tags.push(`${mix.headroomCeiling.value} ceiling`);
  if (mix.mediumEra.enabled) tags.push(`${mix.mediumEra.value} aesthetic`);
  return tags;
}

/**
 * Deterministic multi-factor instrument selector:
 * Combines subGenre, optional secondary blend, moods, concept keywords, vocalMode, and energy.
 */
export function buildSmartInstrumentSelection(config: ProducerConfig): SelectedInstrument[] {
  const primarySpec = GENRE_DATABASE[config.subGenre];
  const secondarySpec = config.blend.enabled
    ? GENRE_DATABASE[config.blend.secondarySubGenre]
    : null;

  const suggestedSet = new Set(primarySpec.suggestedInstruments);
  const secondarySet = new Set(secondarySpec?.suggestedInstruments ?? []);
  const contextTokens = [
    ...config.moods.map((m) => m.toLowerCase()),
    ...config.concept.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2),
    config.energy.toLowerCase(),
    config.subGenre.toLowerCase(),
  ];

  const currentIds = new Set(config.selectedInstruments.map((i) => i.id));

  const scored = WORLD_INSTRUMENTS.map((inst) => {
    let score = 0;
    if (suggestedSet.has(inst.id)) score += 46;
    if (secondarySet.has(inst.id)) score += 28;

    const hay = `${inst.name} ${inst.promptTag} ${inst.tags.join(' ')} ${inst.origin || ''}`.toLowerCase();
    for (const tok of contextTokens) {
      if (hay.includes(tok)) score += 16;
    }

    if (config.vocalMode !== 'instrumental' && inst.category === 'Vocals & Choirs') {
      score += 24;
    }
    if (config.energy === 'Peak' || config.energy === 'Explosive') {
      if (inst.category === 'Drum Machines' || inst.category === 'Bass & Sub') score += 10;
    }
    if (
      config.moods.some((m) => /ethereal|cinematic|organic|world|tribal|dub/i.test(m)) &&
      (inst.category === 'World Percussion' ||
        inst.category === 'Orchestral Strings' ||
        inst.category === 'Brass & Woodwinds' ||
        inst.category === 'FX & Foley')
    ) {
      score += 18;
    }

    // Encourage fresh timbral exploration when re-rolling Smart Select
    if (score > 0 || suggestedSet.size > 0) {
      if (!currentIds.has(inst.id)) {
        score += 14;
      }
      score += Math.random() * 20;
    }

    return { inst, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored
    .filter((s) => s.score > 0)
    .slice(0, 7)
    .map(({ inst }) => ({
      id: inst.id,
      name: inst.name,
      promptTag: inst.promptTag,
      role: inst.defaultRole,
    }));
}

export const INTRO_STYLE_OPTIONS: {
  id: IntroStyle;
  label: string;
  description: string;
}[] = [
  { id: 'auto', label: 'Auto (Varia Ogni Volta)', description: 'Cambia stile di apertura ad ogni generazione' },
  { id: 'ambient-drone', label: 'Ambient / Drone Swell', description: 'Zero batteria iniziale, pad & sub drone' },
  { id: 'melodic-arp', label: 'Melodic Arp / Riff Tease', description: 'Parte con arpeggio/synth filtrato e delay' },
  { id: 'stripped-perc', label: 'Stripped Perc / Hats', description: 'Solo hi-hat, rimshot e groove senza cassa' },
  { id: 'acid-modular', label: 'Acid / Modular Sweep', description: 'Sequenza 303/modulare con filtro crescente' },
  { id: 'dub-vinyl', label: 'Vinyl & Dub Tape Splash', description: 'Crepitio vinile, spring reverb & tape echo' },
  { id: 'vocal-whisper', label: 'Vocal / Choir Whisper', description: 'Respiro/coro atmosferico prima del beat' },
  { id: 'cold-drop', label: 'Cold Drop Immediato', description: 'Impatto pieno da battuta 1 senza intro lunga' },
];

type ConcreteIntroStyle = Exclude<IntroStyle, 'auto'>;
const CONCRETE_INTRO_STYLES: ConcreteIntroStyle[] = [
  'ambient-drone',
  'melodic-arp',
  'stripped-perc',
  'acid-modular',
  'dub-vinyl',
  'vocal-whisper',
  'cold-drop',
];
let lastAutoIntroStyle: ConcreteIntroStyle | null = null;
const recentIntroLines: string[] = [];

function introMatchesArchetype(line: string, archetype: ConcreteIntroStyle): boolean {
  const lower = line.toLowerCase();
  if (recentIntroLines.includes(lower)) return false;
  switch (archetype) {
    case 'ambient-drone':
      return /(no drums|no kick|drone|ambient|pad swell)/i.test(lower) && !/(909|mix-in|4\/4 kick)/i.test(lower);
    case 'melodic-arp':
      return /(arp|melod|motif|riff|ping-pong|no kick)/i.test(lower);
    case 'stripped-perc':
      return /(hat|rimshot|shaker|polyrhythm|kick muted|no kick)/i.test(lower);
    case 'acid-modular':
      return /(acid|303|modular|resonant|filter sweep)/i.test(lower);
    case 'dub-vinyl':
      return /(vinyl|crackle|dub|spring|tape echo)/i.test(lower);
    case 'vocal-whisper':
      return /(whisper|breath|vocal|choir)/i.test(lower);
    case 'cold-drop':
      return /(cold|instant|bar 1|immediate|impact)/i.test(lower);
  }
}

export function resolveIntroArchetype(config: ProducerConfig): ConcreteIntroStyle {
  const chosen = config.introStyle ?? 'auto';
  if (chosen !== 'auto') {
    if (chosen === 'vocal-whisper' && config.vocalMode === 'instrumental') {
      return 'ambient-drone';
    }
    return chosen;
  }

  const pool = CONCRETE_INTRO_STYLES.filter((style) => {
    if (style === 'vocal-whisper' && config.vocalMode === 'instrumental') return false;
    return style !== lastAutoIntroStyle;
  });
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? 'ambient-drone';
  lastAutoIntroStyle = picked;
  return picked;
}

export function buildCustomIntroLine(
  config: ProducerConfig,
  archetype: ConcreteIntroStyle
): string {
  const byRole = (role: string) =>
    config.selectedInstruments
      .filter((i) => i.role === role)
      .map((i) => i.name)
      .slice(0, 2)
      .join(' & ');
  const rhythmCue = byRole('Rhythm/Perc') || 'crisp analog percussion';
  const bassCue = byRole('Bass') || 'deep sub-bass';
  const leadCue = byRole('Lead') || byRole('Arp/Pluck') || 'hypnotic synth motif';
  const padCue = byRole('Pad/Atmos') || 'evolving atmospheric pad';
  const fxInstCue = byRole('FX/Texture') || 'textured tape noise';
  const moodCue = config.moods.slice(0, 2).join(' & ') || 'hypnotic';

  switch (archetype) {
    case 'ambient-drone':
      return `[Intro: NO drums or kick for first 16 bars, ${moodCue} ${padCue} swell with ${fxInstCue} and deep sub-drone fade-in]`;
    case 'melodic-arp':
      return `[Intro: solo filtered ${leadCue} motif with ping-pong tape delay, NO kick yet, subtle ${padCue} tension]`;
    case 'stripped-perc':
      return `[Intro: stripped-back ${rhythmCue} & offbeat hi-hat polyrhythm in ${config.groove}, kick muted until build-up]`;
    case 'acid-modular':
      return `[Intro: resonant modular & ${bassCue} filter sweep, squelchy LPF opening over ${fxInstCue}, ${config.groove}]`;
    case 'dub-vinyl':
      return `[Intro: vinyl crackle, spring reverb chord splash & ${fxInstCue} tape echo, sparse ${rhythmCue} skank]`;
    case 'vocal-whisper':
      return `[Intro: ethereal ${moodCue} vocal breath & reversed reverb tail over ${padCue}, drums absent]`;
    case 'cold-drop':
      return `[Intro: 2-bar cold impact straight into locked ${bassCue}, ${rhythmCue} and ${leadCue} at ${config.bpm} BPM]`;
  }
}

export const LENGTH_CUES: Record<TrackLength, { label: string; introCue: string; outroCue: string }> = {
  teaser: {
    label: '1:30 Teaser / Drop Edit',
    introCue: '4-bar punchy hook intro, instant energy',
    outroCue: '4-bar impact stinger outro',
  },
  radio: {
    label: '3:00 Radio / Streaming Edit',
    introCue: '8-bar tight groove intro',
    outroCue: '8-bar melodic fade-out',
  },
  club: {
    label: '5:30 Club Mix',
    introCue: '16-bar DJ-friendly percussive mix-in, filtered kick',
    outroCue: '16-bar DJ-friendly stripped-back beat outro',
  },
  extended: {
    label: '8:00+ Extended DJ Mix',
    introCue: '32-bar hypnotic DJ-friendly intro, gradual sub & hi-hat build',
    outroCue: '32-bar DJ-friendly minimal percussion outro for seamless mixing',
  },
};

const HOOK_BANK: Record<MainGenre, Record<string, string[]>> = {
  House: {
    English: ['Feel the frequency rise', 'Lose yourself in the night', 'Move your body to the bassline', 'Until the morning light'],
    Italiano: ['Senti il battito salire', 'Nel buio della notte', 'Lascia andare la mente', 'Fino all’alba'],
    Español: ['Siente el ritmo en la piel', 'Baila hasta el amanecer', 'En la frecuencia del club'],
    Français: ['Dans la chaleur de la nuit', 'Laisse le groove te guider', 'Sous les stroboscopes'],
  },
  Techno: {
    English: ['System override', 'Pulse in the machine', 'No sleep, pure voltage', 'Deep inside the concrete'],
    Italiano: ['Impulso nel cemento', 'Frequenza costante', 'Oltre il limite', 'Nel cuore della notte'],
    Deutsch: ['Tiefe Frequenz', 'Maschine im Takt', 'Nacht ohne Ende', 'Druck im Raum'],
  },
  Dub: {
    English: ['Echoes in the heavyweight bass', 'Sound system vibration', 'Step through the mist', 'Roots and thunder'],
    'Jamaican Patois': ['Heavyweight bassline a drop', 'Sound system pressure rise', 'Dubplate selection time'],
    Italiano: ['Vibrazioni profonde nel basso', 'Eco infinito nella notte', 'Radici e tuono'],
  },
  Trance: {
    English: ['Touch the edge of eternity', 'Through the cosmic horizon', 'Higher than the stars above', 'Awaken the light within'],
    Italiano: ['Oltre l’orizzonte cosmico', 'Luce tra le stelle', 'Senza più confini'],
    Español: ['Hacia la luz infinita', 'Más allá del universo'],
  },
  Fusion: {
    English: ['Cross the sonic boundary', 'Where rhythm meets the void', 'Electric pulse alive'],
    Italiano: ['Oltre ogni confine sonoro', 'Onde elettriche nel buio'],
  },
};

function pickClubLines(
  mainGenre: MainGenre,
  primaryLang: LanguageOption,
  secondaryLang: LanguageOption | 'None',
  full: boolean
): string[] {
  const bank = HOOK_BANK[mainGenre] ?? HOOK_BANK.House;
  const primaryPool = bank[primaryLang] ?? bank.English ?? ['Feel the pulse'];
  const lines = full ? primaryPool.slice(0, 4) : primaryPool.slice(0, 2);

  if (secondaryLang !== 'None' && secondaryLang !== primaryLang) {
    const secPool = bank[secondaryLang] ?? HOOK_BANK.House[secondaryLang] ?? [];
    if (secPool.length > 0) {
      lines.push(secPool[0]);
    }
  }
  return lines;
}

function buildVocalDescriptorTags(config: ProducerConfig): string[] {
  if (config.vocalMode === 'instrumental') return ['instrumental only', 'no vocals'];

  const suno = getSunoSettings(config);
  const tags: string[] = [];
  if (suno.vocalGender !== 'auto') {
    tags.push(`${suno.vocalGender} vocals`);
  }
  if (config.vocalStyle.trim()) tags.push(config.vocalStyle.trim());
  tags.push(`${config.primaryLanguage} vocals`);
  if (config.secondaryLanguage !== 'None' && config.secondaryLanguage !== config.primaryLanguage) {
    tags.push(`${config.secondaryLanguage} bilingual vocal hook`);
  }
  if (config.choirMode !== 'none') {
    const choirLabels: Record<string, string> = {
      'gospel-house': 'soulful gospel house choir',
      'ethereal-trance': 'ethereal soaring trance choir',
      'dark-gregorian': 'dark haunting gregorian choir',
      'dub-harmony': 'dub harmony backing choir',
      'rave-crowd': 'energetic rave crowd chants',
    };
    tags.push(choirLabels[config.choirMode] || config.choirMode);
  }
  if (config.vocalChops !== 'none') {
    tags.push(`${config.vocalChops.replace('-', ' ')} vocal chops`);
  }
  for (const vfx of config.vocalFx) {
    tags.push(`${vfx} on vocals`);
  }
  return tags;
}

const TITLE_STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'from', 'into', 'over', 'under', 'through',
  'track', 'prompt', 'session', 'studio', 'mix', 'beat', 'sound', 'sounds',
  'techno', 'house', 'dub', 'trance', 'fusion', 'melodic', 'acid', 'deep',
  'minimal', 'progressive', 'afro', 'organic', 'driving', 'peak', 'time',
  'late', 'night', 'late-night', 'vibe', 'energy', 'style', 'music',
  'electronic', 'club', 'bpm', 'analog', 'warm', 'cold', 'drop', 'intro',
]);

export function buildTrackTitle(config: ProducerConfig): string {
  const sourceText = `${config.concept} ${config.customLyrics}`;
  const evocativeWords = sourceText
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !TITLE_STOP_WORDS.has(w.toLowerCase()))
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

  const uniqueWords = Array.from(new Set(evocativeWords));

  const titleRootsByGenre: Record<MainGenre, string[]> = {
    House: ['Velvet', 'Golden', 'Solaris', 'Mirage', 'Riviera', 'Amber', 'Midnight', 'Lucid'],
    Techno: ['Obsidian', 'Monolith', 'Kinetix', 'Vortex', 'Static', 'Cobalt', 'Nocturne', 'Eclipse'],
    Dub: ['Zion', 'Emerald', 'Canyon', 'Roots', 'Chamber', 'Distant', 'Sacred', 'Twilight'],
    Trance: ['Aether', 'Solstice', 'Celestial', 'Horizon', 'Aurora', 'Astral', 'Elysian', 'Zenith'],
    Fusion: ['Prism', 'Nexus', 'Liminal', 'Chroma', 'Parallax', 'Cipher', 'Helix', 'Vector'],
  };
  const titleNounsByGenre: Record<MainGenre, string[]> = {
    House: ['Tide', 'Silhouette', 'Afterglow', 'Boulevard', 'Pulse', 'Horizon'],
    Techno: ['Signal', 'Protocol', 'Cathedral', 'Voltage', 'Vector', 'Fracture'],
    Dub: ['Pressure', 'Echoes', 'Transmission', 'Frequency', 'Shadow', 'Resonance'],
    Trance: ['Ascension', 'Odyssey', 'Starlight', 'Drift', 'Infinity', 'Bloom'],
    Fusion: ['Architecture', 'Alchemy', 'Spectrum', 'Drift', 'Phase', 'State'],
  };

  if (uniqueWords.length >= 2) {
    const nounPool = titleNounsByGenre[config.mainGenre] ?? titleNounsByGenre.Techno;
    const noun = nounPool[Math.floor(Math.random() * nounPool.length)];
    return `${uniqueWords[0]} ${uniqueWords[1]}`.length <= 24
      ? `${uniqueWords[0]} ${uniqueWords[1]}`
      : `${uniqueWords[0]} ${noun}`;
  }

  const roots = titleRootsByGenre[config.mainGenre] ?? titleRootsByGenre.Techno;
  const nouns = titleNounsByGenre[config.mainGenre] ?? titleNounsByGenre.Techno;
  const root = uniqueWords[0] ?? roots[Math.floor(Math.random() * roots.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return root.toLowerCase() === noun.toLowerCase() ? `${roots[0]} ${noun}` : `${root} ${noun}`;
}

export function buildCoverArtPrompt(config: ProducerConfig, trackTitle: string): string {
  const paletteByGenre: Record<MainGenre, string> = {
    House: 'warm amber and gold analog light leaks, late-night vinyl club photography',
    Techno: 'monochrome concrete brutalist architecture, sharp cyan laser beam, industrial fog',
    Dub: 'deep emerald and ultraviolet smoke, vintage Jamaican sound system speaker stacks, analog tape reels',
    Trance: 'cosmic indigo and magenta nebula horizon, iridescent geometric light prism, ethereal glow',
    Fusion: 'holographic liquid chrome and deep obsidian glass, futuristic cybernetic minimalism',
  };
  const moodStr = config.moods.slice(0, 3).join(', ').toLowerCase() || 'hypnotic, underground';
  const conceptStr = config.concept.trim() ? `, theme: ${config.concept.trim()}` : '';
  return `Minimalist high-end electronic music EP cover art for "${trackTitle}" (${config.subGenre}), ${paletteByGenre[config.mainGenre]}, ${moodStr} atmosphere${conceptStr}, square 1:1 album artwork, 8k editorial photography, no text, no watermark`;
}

export function buildDeterministicPrompt(config: ProducerConfig): GeneratedPromptResult {
  const primarySpec = GENRE_DATABASE[config.subGenre];
  const secondarySpec = config.blend.enabled
    ? GENRE_DATABASE[config.blend.secondarySubGenre]
    : null;

  const blended = secondarySpec
    ? blendGenres(primarySpec, secondarySpec, config.blend.ratio)
    : null;

  const effectiveBpm = blended ? blended.weightedBpm : config.bpm;
  const genreLabel = blended ? blended.title : config.subGenre;
  const keyTag = config.key === 'AI Decide' ? primarySpec.defaultKey : config.key;

  const instrumentTags = config.selectedInstruments.map(
    (inst) => `${inst.promptTag} (${inst.role})`
  );
  const mixTags = collectActiveMixTags(config.mixMastering);
  const vocalTags = buildVocalDescriptorTags(config);
  const instFxTags = config.instrumentFx.map((fx) => `${fx}`);
  const moodTags = config.moods.map((m) => m.toLowerCase());
  const suno = getSunoSettings(config);
  const sunoModeTags =
    config.targetPlatform === 'suno' && suno.maxMode
      ? ['studio master fidelity']
      : [];
  const stemSpec = STEM_LAYER_SPECS[config.stemTarget ?? 'full'];
  const stemPrefix = stemSpec.id !== 'full' ? [stemSpec.styleTag] : [];

  const topHitBlueprint = findRelevantTopHitBlueprints(config, 1)[0];

  const coreParts: string[] = [
    ...stemPrefix,
    genreLabel,
    `${effectiveBpm} BPM`,
    keyTag,
    LENGTH_CUES[config.trackLength].label,
    `${config.energy} energy`,
    config.groove,
    ...moodTags,
    ...(config.concept.trim() ? [config.concept.trim()] : []),
    ...instrumentTags,
    ...instFxTags,
    ...vocalTags,
    ...mixTags,
    ...sunoModeTags,
    ...(stemSpec.id === 'full' && topHitBlueprint ? topHitBlueprint.styleTokens.slice(0, 2) : []),
    primarySpec.grooveSignature,
    blended ? blended.soundDesignDNA : primarySpec.soundDesignDNA,
  ];

  const stylePrompt =
    config.targetPlatform === 'suno'
      ? fitToCharBudget(coreParts, config.sunoMaxChars)
      : [
          ...coreParts,
          `mastering quality: ${primarySpec.mixProfile}`,
          `track format: ${LENGTH_CUES[config.trackLength].label}`,
        ].join(', ');

  // Build arrangement + metatags + lyrics
  const lengthMeta = LENGTH_CUES[config.trackLength];
  const activeSections = config.arrangement.filter((s) => s.enabled);
  const lines: string[] = [];

  const choirCue =
    config.choirMode !== 'none' ? `, ${config.choirMode.replace('-', ' ')} choir` : '';
  const vfxCue =
    config.vocalFx.length > 0 ? `, ${config.vocalFx.join(' + ')}` : '';
  const ifxCue =
    config.instrumentFx.length > 0 ? `, FX: ${config.instrumentFx.join(' + ')}` : '';
  const chopCue =
    config.vocalChops !== 'none' ? `, ${config.vocalChops.replace('-', ' ')} vocal chops` : '';

  const customRaw = config.customLyrics.trim();
  const hasCustomMetatags =
    config.vocalMode !== 'instrumental' && customRaw.length > 0 && /\[[^\]]+\]/.test(customRaw);

  if (hasCustomMetatags) {
    const hasIntro = activeSections.some((s) => s.id === 'intro');
    const hasOutro = activeSections.some((s) => s.id === 'outro');
    if (hasIntro) {
      lines.push(`[Intro: ${lengthMeta.introCue}, ${config.groove}]`, '');
    }
    lines.push(customRaw, '');
    if (hasOutro) {
      lines.push(`[Outro: ${lengthMeta.outroCue}]`, '');
    }
  } else {
    const customPlainLines =
      config.vocalMode !== 'instrumental' && customRaw.length > 0
        ? customRaw
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
        : null;

    const generatedLines =
      config.vocalMode === 'instrumental'
        ? []
        : customPlainLines ??
          pickClubLines(
            config.mainGenre,
            config.primaryLanguage,
            config.secondaryLanguage,
            config.vocalMode === 'full-lyrics'
          );

    const vocalSectionIds = activeSections.filter(
      (s) => s.id !== 'intro' && s.id !== 'outro'
    ).length;
    const chunkSize =
      customPlainLines && vocalSectionIds > 0
        ? Math.max(1, Math.ceil(customPlainLines.length / vocalSectionIds))
        : 1;

    const byRole = (role: string) =>
      config.selectedInstruments
        .filter((i) => i.role === role)
        .map((i) => i.name)
        .slice(0, 2)
        .join(' & ');
    const rhythmCue = byRole('Rhythm/Perc') || 'filtered analog percussion';
    const bassCue = byRole('Bass') || 'warm sub-bass';
    const leadCue = byRole('Lead') || byRole('Arp/Pluck') || 'hypnotic synth motif';
    const padCue = byRole('Pad/Atmos') || 'evolving atmospheric pad';
    const fxInstCue = byRole('FX/Texture') || 'textured tape noise';
    const moodCue = config.moods.slice(0, 2).join(' & ') || 'hypnotic';

    const introArchetype = resolveIntroArchetype(config);
    const customIntroLine = buildCustomIntroLine(config, introArchetype);
    const buildupVariants = [
      `[Build-up: rising filter sweep on ${leadCue}, tight snare roll, white noise riser${chopCue}]`,
      `[Build-up: LPF opening on ${bassCue} & ${leadCue}, pitch-rising ${fxInstCue}, percussive acceleration${chopCue}]`,
      `[Build-up: rhythmic tension with ${rhythmCue} fills, resonant filter automation, ${moodCue} crescendo${chopCue}]`,
    ];
    const breakdownVariants = (revCue: string) => [
      `[Breakdown: kick muted, ${revCue} wash over ${padCue}, emotional ${moodCue} suspension${choirCue}]`,
      `[Breakdown: stripped sub-bass, ${padCue} & ${leadCue} call-and-response in ${revCue} space${choirCue}]`,
      `[Breakdown: cavernous ${revCue} tail, ${fxInstCue} textures, stripped ${rhythmCue} echo${choirCue}]`,
    ];
    const outroVariants = [
      `[Outro: ${lengthMeta.outroCue}, ${rhythmCue} & ${bassCue} gradual filter-down]`,
      `[Outro: ${lengthMeta.outroCue}, ${padCue} & ${fxInstCue} dissolving into club mix-out]`,
    ];
    const pickVariant = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

    let lyricCursor = 0;
    for (const section of activeSections) {
      if (section.id === 'intro') {
        lines.push(customIntroLine);
        if (config.vocalMode === 'instrumental') {
          lines.push(`[${moodCue} instrumental opening: ${config.bpm} BPM ${config.groove} — ${topHitBlueprint?.signatureHook ?? config.subGenre}]`);
        }
      } else if (section.id === 'buildup' || section.id === 'buildup2') {
        lines.push(
          section.id === 'buildup' && topHitBlueprint
            ? topHitBlueprint.arrangementCues.buildup
            : pickVariant(buildupVariants)
        );
        if (config.vocalMode !== 'instrumental' && generatedLines.length > 0) {
          lines.push(`[Pre-Drop Vocal${vfxCue}]`);
          if (customPlainLines) {
            const slice = customPlainLines.slice(lyricCursor, lyricCursor + chunkSize);
            if (slice.length > 0) lines.push(...slice);
            lyricCursor += slice.length;
          } else {
            lines.push(generatedLines[lyricCursor % generatedLines.length]);
            lyricCursor++;
          }
        }
      } else if (section.id === 'drop1' || section.id === 'drop2') {
        const kickCue = config.mixMastering.kickCharacter.enabled
          ? config.mixMastering.kickCharacter.value
          : 'punchy club';
        const scCue = config.mixMastering.sidechain.enabled
          ? `, ${config.mixMastering.sidechain.value} sidechain`
          : '';
        const dropTag =
          section.id === 'drop2'
            ? `[Drop 2: intensified ${kickCue} & ${bassCue} slam${scCue}, ${leadCue} variation, peak energy ${section.energy}/10${choirCue}${ifxCue}]`
            : `[Drop: full ${kickCue} kick & ${bassCue} impact${scCue}, ${leadCue} driving hook, peak energy ${section.energy}/10${choirCue}${ifxCue}]`;
        lines.push(dropTag);
        if (config.vocalMode !== 'instrumental' && generatedLines.length > 0) {
          lines.push(`[Vocal Hook${vfxCue}${chopCue}]`);
          if (customPlainLines) {
            const slice = customPlainLines.slice(lyricCursor, lyricCursor + chunkSize);
            if (slice.length > 0) lines.push(...slice);
            lyricCursor += slice.length;
          } else {
            lines.push(generatedLines[lyricCursor % generatedLines.length]);
            lyricCursor++;
          }
        } else {
          lines.push(`[${moodCue} club impact: ${leadCue} over locked ${kickCue} kick & ${bassCue}]`);
        }
      } else if (section.id === 'breakdown') {
        const revCue = config.mixMastering.reverbEngine.enabled
          ? config.mixMastering.reverbEngine.value
          : 'atmospheric';
        lines.push(pickVariant(breakdownVariants(revCue)));
        if (config.vocalMode !== 'instrumental' && generatedLines.length > 0) {
          lines.push(`[Atmospheric Vocal${vfxCue}]`);
          if (customPlainLines) {
            const slice = customPlainLines.slice(lyricCursor, lyricCursor + chunkSize);
            if (slice.length > 0) lines.push(...slice);
            lyricCursor += slice.length;
          } else {
            lines.push(generatedLines[lyricCursor % generatedLines.length]);
            lyricCursor++;
          }
        }
      } else if (section.id === 'outro') {
        lines.push(pickVariant(outroVariants));
      }
      lines.push('');
    }
  }

  const excludeBase: string[] = [];
  if (stemSpec.autoExclude) excludeBase.push(stemSpec.autoExclude);
  if (config.excludeStyles.trim()) excludeBase.push(config.excludeStyles.trim());
  if (config.vocalMode === 'instrumental' && stemSpec.id !== 'vocals') {
    excludeBase.push('vocals, singing, spoken word, rap, acapella');
  }
  excludeBase.push('lo-fi phone mic, off-beat drums, harsh digital clipping, acoustic country');

  const producerNotes: string[] = [
    `Groove & Low-End: ${blended ? blended.kickBassRelation : primarySpec.kickBassRelation}`,
    `Mix Architecture: ${
      mixTags.length > 0 ? mixTags.slice(0, 4).join(' | ') : primarySpec.mixProfile
    }`,
    `Target Format: ${config.targetPlatform.toUpperCase()} (${lengthMeta.label}) @ ${effectiveBpm} BPM in ${keyTag}`,
    ...(primarySpec.producerTips.slice(0, 2)),
  ];

  const baseTitle = buildTrackTitle(config);
  const trackTitle =
    stemSpec.id !== 'full' ? `${baseTitle} [STEM: ${stemSpec.label}]` : baseTitle;

  return {
    trackTitle,
    stylePrompt,
    arrangementAndLyrics: lines.join('\n').trim(),
    excludePrompt: excludeBase.join(', '),
    coverArtPrompt: buildCoverArtPrompt(config, trackTitle),
    producerNotes,
    engineUsed: 'deterministic',
    targetPlatform: config.targetPlatform,
    generatedAt: new Date().toISOString(),
  };
}

export function buildEpReleasePack(
  config: ProducerConfig,
  baseResult?: GeneratedPromptResult | null
): EpReleasePack {
  const clubConfig: ProducerConfig = { ...config, trackLength: 'club' };
  const dubConfig: ProducerConfig = {
    ...config,
    trackLength: 'extended',
    vocalMode: 'instrumental',
    choirMode: 'none',
    vocalChops: 'none',
    vocalFx: [],
    mixMastering: {
      ...config.mixMastering,
      delayMatrix: { enabled: true, value: 'Dub Feedback Oscillation' },
      reverbEngine: { enabled: true, value: 'Spring Dub Tank' },
    },
  };
  const radioConfig: ProducerConfig = { ...config, trackLength: 'radio' };

  const clubMix =
    baseResult && config.trackLength === 'club'
      ? baseResult
      : buildDeterministicPrompt(clubConfig);
  const dubInstrumental = buildDeterministicPrompt(dubConfig);
  const radioEdit = buildDeterministicPrompt(radioConfig);

  const baseTitle = baseResult?.trackTitle || clubMix.trackTitle;
  return {
    trackTitle: baseTitle,
    clubMix: { ...clubMix, trackTitle: `${baseTitle} (Original Club Mix)` },
    dubInstrumental: {
      ...dubInstrumental,
      trackTitle: `${baseTitle} (Dub / Instrumental Version)`,
    },
    radioEdit: { ...radioEdit, trackTitle: `${baseTitle} (Radio Edit)` },
  };
}

export function buildSunoExtendPrompt(
  config: ProducerConfig,
  baseResult: GeneratedPromptResult,
  targetSection: 'drop2' | 'outro'
): { stylePrompt: string; continuationTags: string } {
  const kickCue = config.mixMastering.kickCharacter.enabled
    ? config.mixMastering.kickCharacter.value
    : 'punchy club';
  const keyTag =
    config.key === 'AI Decide' ? GENRE_DATABASE[config.subGenre].defaultKey : config.key;

  const continuationTags =
    targetSection === 'drop2'
      ? `[Continue seamlessly at ${config.bpm} BPM in ${keyTag}]\n\n[Build-up 2: tension snare roll, high-pass filter opening, white noise riser]\n\n[Drop 2: explosive ${kickCue} kick & sub-bass return, full main synth hook, peak club energy 10/10]\n\n[Outro: 16-bar DJ-friendly stripped percussion mix-out]`
      : `[Continue seamlessly at ${config.bpm} BPM in ${keyTag}]\n\n[Outro: 32-bar DJ-friendly minimal percussion mix-out, gradual low-pass filter sweep, lingering reverb tail, steady 4/4 kick for seamless transition]`;

  return {
    stylePrompt: baseResult.stylePrompt,
    continuationTags,
  };
}

export function enforceMandatoryPromptFields(
  llmStylePrompt: string,
  config: ProducerConfig
): string {
  const primarySpec = GENRE_DATABASE[config.subGenre];
  const secondarySpec = config.blend.enabled
    ? GENRE_DATABASE[config.blend.secondarySubGenre]
    : null;
  const blended = secondarySpec
    ? blendGenres(primarySpec, secondarySpec, config.blend.ratio)
    : null;

  const effectiveBpm = blended ? blended.weightedBpm : config.bpm;
  const genreLabel = blended ? blended.title : config.subGenre;
  const keyTag = config.key === 'AI Decide' ? primarySpec.defaultKey : config.key;
  const lengthLabel = LENGTH_CUES[config.trackLength].label;

  const llmLower = llmStylePrompt.toLowerCase();
  const missingSpine: string[] = [];

  if (!llmLower.includes(config.subGenre.toLowerCase())) {
    missingSpine.push(genreLabel);
  } else if (blended && !llmLower.includes(config.blend.secondarySubGenre.toLowerCase())) {
    missingSpine.push(blended.title);
  }
  if (!llmLower.includes(`${effectiveBpm}`)) {
    missingSpine.push(`${effectiveBpm} BPM`);
  }
  if (!llmLower.includes(keyTag.toLowerCase())) {
    missingSpine.push(keyTag);
  }
  if (!llmLower.includes(config.trackLength) && !llmLower.includes('mix') && !llmLower.includes('edit') && !llmLower.includes('teaser')) {
    missingSpine.push(lengthLabel);
  }
  if (!llmLower.includes(config.energy.toLowerCase())) {
    missingSpine.push(`${config.energy} energy`);
  }
  if (!llmLower.includes(config.groove.toLowerCase())) {
    missingSpine.push(config.groove);
  }

  for (const mood of config.moods) {
    if (!llmLower.includes(mood.toLowerCase())) {
      missingSpine.push(mood.toLowerCase());
    }
  }

  if (config.concept.trim() && !llmLower.includes(config.concept.trim().slice(0, 14).toLowerCase())) {
    missingSpine.push(config.concept.trim());
  }

  // Ensure ALL selected instruments are included
  for (const inst of config.selectedInstruments) {
    const nameToken = inst.name.toLowerCase();
    const tagToken = inst.promptTag.toLowerCase();
    if (!llmLower.includes(nameToken) && !llmLower.includes(tagToken)) {
      missingSpine.push(`${inst.promptTag} (${inst.role})`);
    }
  }

  // Ensure active Mix & Mastering modules are not dropped
  for (const mixTag of collectActiveMixTags(config.mixMastering)) {
    const keyToken = mixTag.split(' ')[0].toLowerCase();
    if (!llmLower.includes(keyToken)) {
      missingSpine.push(mixTag);
    }
  }

  // Ensure active Vocal / Choir / Chops / Instrumental FX are not dropped
  for (const vTag of buildVocalDescriptorTags(config)) {
    const keyToken = vTag.split(' ')[0].toLowerCase();
    if (!llmLower.includes(keyToken)) {
      missingSpine.push(vTag);
    }
  }
  for (const ifx of config.instrumentFx) {
    const keyToken = ifx.split(' ')[0].toLowerCase();
    if (!llmLower.includes(keyToken)) {
      missingSpine.push(ifx);
    }
  }

  const allowedGenres = new Set<string>([config.subGenre.toLowerCase()]);
  if (blended) {
    allowedGenres.add(config.blend.secondarySubGenre.toLowerCase());
  }
  const otherGenreNames = Object.keys(GENRE_DATABASE)
    .map((g) => g.toLowerCase())
    .filter((g) => !allowedGenres.has(g));

  const llmParts = llmStylePrompt
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((part) => {
      const partLower = part.toLowerCase();
      return !otherGenreNames.some(
        (other) =>
          partLower === other ||
          partLower.startsWith(`${other} `) ||
          partLower.endsWith(` ${other}`)
      );
    });

  const mergedParts = [...missingSpine, ...llmParts];

  return config.targetPlatform === 'suno'
    ? fitToCharBudget(mergedParts, config.sunoMaxChars)
    : mergedParts.join(', ');
}

export function validateOrRepairArrangement(
  llmArrangement: string,
  config: ProducerConfig,
  fallbackArrangement: string
): string {
  const trimmed = llmArrangement.trim();
  if (!trimmed) return fallbackArrangement;

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  // Detect single-line JSON/array echo like "[Intro: [energy 4/10], Build-up: [energy 7/10]...]"
  const looksLikeEchoedArray =
    lines.length <= 2 ||
    /\[energy\s+\d+\/10\]/i.test(trimmed) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']') && !trimmed.includes('\n'));

  if (looksLikeEchoedArray) {
    return fallbackArrangement;
  }

  // Must contain at least 2 distinct bracketed section metatags on separate lines
  const sectionMatches = trimmed.match(/^\[[^\]]+\]/gm) ?? [];
  if (sectionMatches.length < Math.min(2, config.arrangement.filter((s) => s.enabled).length)) {
    return fallbackArrangement;
  }

  // Ensure user's customLyrics were not dropped by Ollama
  if (config.vocalMode !== 'instrumental' && config.customLyrics.trim().length > 0) {
    const lyricLines = config.customLyrics
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 2 && !l.startsWith('['));
    const lowerOut = trimmed.toLowerCase();
    const missingAny = lyricLines.some((l) => !lowerOut.includes(l.toLowerCase()));
    if (missingAny) {
      return fallbackArrangement;
    }
  }

  // Enforce Suno square-bracket rule and guarantee the [Intro: ...] line obeys the selected/auto IntroStyle archetype
  const introArchetype = resolveIntroArchetype(config);
  const bespokeIntro = buildCustomIntroLine(config, introArchetype);

  const normalizedLines = trimmed.split(/\r?\n/).map((rawLine) => {
    const line = rawLine.trim();
    if (!line) return '';
    if (/^\[intro:/i.test(line)) {
      const chosen = introMatchesArchetype(line, introArchetype) ? line : bespokeIntro;
      recentIntroLines.push(chosen.toLowerCase());
      if (recentIntroLines.length > 8) recentIntroLines.shift();
      return chosen;
    }
    if (line.startsWith('[') && line.endsWith(']')) return line;
    if (line.startsWith('(') && line.endsWith(')')) {
      return `[${line.slice(1, -1).trim()}]`;
    }
    if (config.vocalMode === 'instrumental') {
      return `[${line}]`;
    }
    if (/^(intro|build-?up|drop|breakdown|outro|instrumental|pre-drop|vocal hook|chant|dub)\b/i.test(line)) {
      return `[${line}]`;
    }
    return line;
  });

  return normalizedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function buildOllamaSystemPrompt(config: ProducerConfig): string {
  const noThinkPrefix =
    config.ollamaModel.toLowerCase().includes('producer-ai') ||
    config.ollamaModel.toLowerCase().includes('spark')
      ? '/no_think\n'
      : '';
  return `${noThinkPrefix}You are an elite, Grammy-caliber electronic music producer and mastering engineer specializing in ${config.mainGenre} (${config.subGenre}), sound design, and AI music generation (${config.targetPlatform.toUpperCase()}).

Your job is to synthesize the producer's exact rack selections into a surgical, high-density prompt.
CRITICAL RULES:
1. "stylePrompt" MUST ALWAYS include: exact Genre (and secondary blend if active), exact BPM, Key, Track Length format, Energy, Groove, Moods, all selected Instruments, active Instrumental/Vocal FX, and ONLY active Mix & Mastering modules. NEVER omit genre, BPM, key, or track length! NEVER invent bypassed mix effects.
2. Target platform is ${config.targetPlatform.toUpperCase()}.
   - If SUNO: keep "stylePrompt" strictly under ${config.sunoMaxChars} characters, ultra-dense comma-separated descriptors.
   - If UDIO: format "stylePrompt" as rich production/era/timbre descriptors.
3. "arrangementAndLyrics" MUST be multi-line with \\n\\n between sections, expanding each enabled section into rich, BESPOKE Suno/Udio metatags — NEVER echo back "[energy X/10]" and NEVER repeat generic/boilerplate intros!
   CREATIVITY RULE FOR ARRANGEMENT TAGS: Every [Intro: ...], [Build-up: ...], [Drop: ...], [Breakdown: ...], [Outro: ...] MUST weave the user's ACTUAL selected instruments (by role: Rhythm, Bass, Lead, Pad, FX), moods, concept, vocal/choir settings, and the provided creativeArrangementLens.
   OPENING RULE: [Intro: ...] MUST strictly follow "openingArchetype" and "openingDirective" from the user JSON — NEVER output a generic filtered kick or DJ mix-in intro when openingArchetype is ambient-drone, melodic-arp, stripped-perc, acid-modular, dub-vinyl, or vocal-whisper.
4. SUNO SQUARE-BRACKET RULE: ALL structural, instrument, and mix cues in "arrangementAndLyrics" MUST be inside [square brackets] — NEVER use (round parentheses) or plain unbracketed cue lines, otherwise Suno sings them as vocals! If vocalMode is "instrumental", EVERY single line MUST be inside [square brackets] (zero lyrics, zero vocals), and put "vocals, singing" in excludePrompt.
5. If vocalMode is "hooks" or "full-lyrics", write short, hypnotic, club-authentic phrases in ${config.primaryLanguage}${
    config.secondaryLanguage !== 'None' ? ` mixed with ${config.secondaryLanguage}` : ''
  } inside [Vocal Hook] / [Chant] / [Breakdown] metatags.
6. ANTI-CLONING RULE: If "styleStructureReference" is provided, use it ONLY to learn formatting density and metatag style. NEVER copy its title, concept, or lyrics. Every trackTitle, arrangement, and lyric MUST be 100% original and strictly follow the user's current concept, moods, instruments, vocal settings, and active Mix & Mastering modules.
7. Output ONLY valid JSON matching this exact schema:
{
  "trackTitle": "string (evocative 2-3 word Beatport/label-grade release title inspired by the track's concept, mood, and sonic imagery — NEVER include genre names like Techno/House/Dub/Trance, NEVER use generic words like Track/Prompt/Session/Studio/Mix)",
  "stylePrompt": "string",
  "arrangementAndLyrics": "string",
  "excludePrompt": "string",
  "coverArtPrompt": "string (visual prompt for album/EP cover art, no text)",
  "producerNotes": ["string", "string", "string"]
}`;
}

export function buildOllamaUserPrompt(
  config: ProducerConfig,
  goldExamples: Array<{
    subGenre: string;
    targetPlatform: string;
    stylePrompt: string;
    arrangementAndLyrics: string;
  }> = []
): string {
  const primarySpec = GENRE_DATABASE[config.subGenre];
  const activeMix = collectActiveMixTags(config.mixMastering);
  const activeSections = config.arrangement
    .filter((s) => s.enabled)
    .map((s) => `${s.label} (energy ${s.energy}/10)`);

  const arrangementLenses = [
    'Atmospheric pad/texture swell opening into filtered percussive lock before full bass entry',
    'Hypnotic polyrhythmic percussion & subtle arp tease building into surgical drop impact',
    'Cinematic field-recording / sub-drone tension slowly morphing into driving club groove',
    'Analog tape-echo chord wash & crisp offbeat hats opening into punchy low-end pocket',
    'Surgical micro-percussion & resonant filter modulation teasing the main hook early',
    'Dub-infused spring delay splash & vinyl warmth dropping into deep sub pressure',
    'Minimalist click-and-sub intro escalating via harmonic risers into explosive peak',
    'Raw modular sequence & industrial texture intro with dramatic breakdown contrast',
  ];
  const creativeArrangementLens =
    arrangementLenses[Math.floor(Math.random() * arrangementLenses.length)];

  const openingArchetype = resolveIntroArchetype(config);
  const openingDirective = buildCustomIntroLine(config, openingArchetype);
  const topHitBlueprint = findRelevantTopHitBlueprints(config, 1)[0];

  return JSON.stringify(
    {
      creativeSeed: Math.floor(Math.random() * 1_000_000),
      openingArchetype,
      openingDirective,
      worldTopHitInspiration: topHitBlueprint
        ? {
            scene: topHitBlueprint.scene,
            signatureHook: topHitBlueprint.signatureHook,
            styleTokens: topHitBlueprint.styleTokens,
            sectionIdeas: topHitBlueprint.arrangementCues,
          }
        : null,
      avoidRepetitiveIntros: [
        '16-bar DJ-friendly percussive mix-in',
        'filtered 909 kick intro',
        'NEVER start with a generic filtered kick loop unless openingArchetype is cold-drop',
      ],
      creativeArrangementLens,
      targetPlatform: config.targetPlatform,
      sunoMaxChars: config.sunoMaxChars,
      genre: config.subGenre,
      mainGenre: config.mainGenre,
      blend: config.blend.enabled
        ? {
            secondary: config.blend.secondarySubGenre,
            primaryPercent: config.blend.ratio,
          }
        : null,
      bpm: config.bpm,
      key: config.key === 'AI Decide' ? primarySpec.defaultKey : config.key,
      energy: config.energy,
      groove: config.groove,
      trackLength: LENGTH_CUES[config.trackLength].label,
      moods: config.moods,
      concept: config.concept,
      instruments: config.selectedInstruments.map((i) => `${i.name} (${i.role})`),
      instrumentalFx: config.instrumentFx,
      activeMixMastering: activeMix,
      arrangementSections: activeSections,
      vocal: {
        mode: config.vocalMode,
        gender: getSunoSettings(config).vocalGender,
        style: config.vocalStyle,
        choir: config.choirMode,
        primaryLanguage: config.primaryLanguage,
        secondaryLanguage: config.secondaryLanguage,
        chops: config.vocalChops,
        fx: config.vocalFx,
        customLyrics: config.customLyrics,
      },
      sunoControls:
        config.targetPlatform === 'suno'
          ? {
              stemIsolation:
                config.stemTarget && config.stemTarget !== 'full'
                  ? STEM_LAYER_SPECS[config.stemTarget].styleTag
                  : 'full mix',
              duration: formatDurationMmSs(getEffectiveDurationSec(config)),
              maxMode: getSunoSettings(config).maxMode,
              weirdnessPercent: getSunoSettings(config).weirdness,
              styleInfluencePercent: getSunoSettings(config).styleInfluence,
              varietyPercent: getSunoSettings(config).variety,
              personalize: getSunoSettings(config).personalize,
            }
          : null,
      excludeStyles: config.excludeStyles,
      genreDNA: {
        grooveSignature: primarySpec.grooveSignature,
        kickBassRelation: primarySpec.kickBassRelation,
        soundDesignDNA: primarySpec.soundDesignDNA,
      },
      styleStructureReference:
        goldExamples.length > 0
          ? {
              note: 'Learn formatting & density ONLY — invent 100% original title, lyrics, and phrasing for current selections',
              sampleStyle: goldExamples[0].stylePrompt,
            }
          : null,
    },
    null,
    2
  );
}
