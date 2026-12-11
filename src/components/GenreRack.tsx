import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Blend,
  Clock,
  Disc3,
  Flame,
  Gauge,
  KeyRound,
  Lightbulb,
  Loader2,
  Music2,
  Play,
  Sparkles,
  Square,
  Volume2,
  Waves,
} from 'lucide-react';
import { GENRE_DATABASE, MAIN_GENRES } from '../data/genres.ts';
import {
  PRODUCER_DNA_DATABASE,
  findProducerDnaByQuery,
  type ProducerDnaSignature,
} from '../data/producerDnaDatabase.ts';
import {
  playKeyPreview,
  startGroovePreview,
  stopGroovePreview,
} from '../utils/audioPreview.ts';
import {
  getCamelotLabel,
  getCompatibleCamelotCodes,
} from '../utils/camelot.ts';
import { findRelevantGoldExamples } from '../utils/learningEngine.ts';
import type {
  ConceptSparkOption,
  EnergyLevel,
  GenreSpec,
  GrooveFeel,
  KeyOption,
  LearnedExample,
  MainGenre,
  MoodOption,
  ProducerConfig,
  SubGenre,
  TrackLength,
} from '../types/producer.ts';

interface GenreRackProps {
  config: ProducerConfig;
  onChangeConfig: (patch: Partial<ProducerConfig>) => void;
  onSelectSubGenre: (sub: SubGenre) => void;
  onApplySonicDna?: (dna: ProducerDnaSignature) => void;
  learnedExamples?: LearnedExample[];
}

const GENRE_THEMES: Record<
  MainGenre,
  {
    text: string;
    border: string;
    bgSoft: string;
    pillActive: string;
    ring: string;
    accentHex: string;
  }
> = {
  House: {
    text: 'text-amber-400',
    border: 'border-amber-500/40',
    bgSoft: 'bg-amber-500/10',
    pillActive: 'bg-amber-500/20 text-amber-200 border-amber-500/50',
    ring: 'focus:border-amber-500/60',
    accentHex: '#f59e0b',
  },
  Techno: {
    text: 'text-cyan-400',
    border: 'border-cyan-500/40',
    bgSoft: 'bg-cyan-500/10',
    pillActive: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50',
    ring: 'focus:border-cyan-500/60',
    accentHex: '#06b6d4',
  },
  Dub: {
    text: 'text-emerald-400',
    border: 'border-emerald-500/40',
    bgSoft: 'bg-emerald-500/10',
    pillActive: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50',
    ring: 'focus:border-emerald-500/60',
    accentHex: '#10b981',
  },
  Trance: {
    text: 'text-fuchsia-400',
    border: 'border-indigo-500/40',
    bgSoft: 'bg-indigo-500/10',
    pillActive:
      'bg-gradient-to-r from-indigo-500/25 to-fuchsia-500/25 text-fuchsia-200 border-fuchsia-500/50',
    ring: 'focus:border-fuchsia-500/60',
    accentHex: '#d946ef',
  },
  Fusion: {
    text: 'text-sky-400',
    border: 'border-sky-500/40',
    bgSoft: 'bg-sky-500/10',
    pillActive: 'bg-sky-500/20 text-sky-200 border-sky-500/50',
    ring: 'focus:border-sky-500/60',
    accentHex: '#0ea5e9',
  },
};

const KEY_OPTIONS: KeyOption[] = [
  'AI Decide',
  'C minor',
  'C major',
  'C# minor',
  'D minor',
  'D major',
  'D# minor',
  'E minor',
  'E Phrygian',
  'F minor',
  'F# minor',
  'G minor',
  'G Dorian',
  'G# minor',
  'A minor',
  'A Harmonic Minor',
  'Bb minor',
  'B minor',
];

const ENERGY_LEVELS: EnergyLevel[] = [
  'Low',
  'Medium',
  'High',
  'Peak',
  'Explosive',
];

const GROOVE_FEELS: GrooveFeel[] = [
  'Straight 4/4',
  'Swung 16ths',
  'Rolling 16th',
  'Half-Time Dub',
  'Broken / Syncopated',
];

const TRACK_LENGTHS: Array<{ id: TrackLength; label: string; duration: string }> = [
  { id: 'teaser', label: 'Teaser', duration: '1:30' },
  { id: 'radio', label: 'Radio', duration: '3:00' },
  { id: 'club', label: 'Club', duration: '5:30' },
  { id: 'extended', label: 'Extended', duration: '8:00+' },
];

const MOOD_OPTIONS: MoodOption[] = [
  'Dark',
  'Hypnotic',
  'Euphoric',
  'Atmospheric',
  'Peak-Time',
  'Melancholic',
  'Industrial',
  'Spiritual',
  'Cosmic',
  'Trippy',
  'Uplifting',
  'Raw',
  'Acidic',
  'Deep',
  'Sensual',
  'Groovy',
  'Aggressive',
  'Ethereal',
  'Nostalgic',
  'Futuristic',
  'Relentless',
  'Eerie',
  'Dubby',
  'Lush',
  'Driving',
  'Tribal',
  'Cinematic',
  'Dreamy',
  'Transcendent',
  'Minimalist',
  'Gritty',
  'Psychedelic',
  'Warm',
  'Cybernetic',
  'Ritualistic',
  'Nocturnal',
];

const IDEA_SPARKS: Record<MainGenre, string[]> = {
  House: [
    'Sun-drenched rooftop terrace at dusk, warm Rhodes chords floating over a velvety subline and crisp swung hats.',
    'Intimate 3AM underground loft, soulful vocal fragments echoing through analog tape delay and punchy 909 groove.',
    'Mediterranean coastal sunset session, organic hand percussion weaving around hypnotic Juno-60 filter sweeps.',
  ],
  Techno: [
    'Cavernous Berlin concrete warehouse at 4AM, relentless sub-rumble and strobing modular arpeggios cutting through fog.',
    'Rain-slicked futuristic megalopolis, cold metallic clangs, acid 303 resonance and razor-sharp driving percussion.',
    'Subterranean hypnotic ritual, stripped-back analog pulse slowly evolving with tension-building noise sweeps.',
  ],
  Dub: [
    '1970s Kingston analog sound system session, heavy one-drop sub-bass drenched in spring tank reverb and Space Echo.',
    'Late-night orbital dub transmission, muted brass stabs and melodica phrases dissolving into cosmic tape feedback.',
    'Misty London warehouse dubplate cut, seismic sub pressure with crisp rimshots and psychedelic delay oscillations.',
  ],
  Trance: [
    'Mainstage festival climax under laser-lit night sky, soaring supersaw anthem rising from a lush ethereal breakdown.',
    'Bioluminescent forest clearing at midnight, rolling 16th psy-bassline locked with squelchy FM leads and tribal chants.',
    'High-altitude cosmic journey, crystalline arpeggios cascading over emotional minor chord progressions.',
  ],
  Fusion: [
    'Cross-pollinated club hybrid merging warm swung dub chords with relentless driving techno percussion.',
    'Afro-futurist warehouse ritual blending polyrhythmic hand drums with dark melodic modular synth leads.',
    '303 acid squelch colliding with euphoric trance breakdowns over a broken-beat warehouse foundation.',
  ],
};

export const GenreRack: React.FC<GenreRackProps> = ({
  config,
  onChangeConfig,
  onSelectSubGenre,
  onApplySonicDna,
  learnedExamples = [],
}) => {
  const [activePillar, setActivePillar] = useState<MainGenre>(config.mainGenre);
  const tapTimestampsRef = useRef<number[]>([]);
  const [sparkChoices, setSparkChoices] = useState<ConceptSparkOption[]>([]);
  const [loadingSparks, setLoadingSparks] = useState(false);
  const sparkHistoryRef = useRef<string[]>([]);
  const [dnaQuery, setDnaQuery] = useState('');
  const [dnaLoading, setDnaLoading] = useState(false);
  const [dnaAppliedLabel, setDnaAppliedLabel] = useState<string | null>(null);
  const [groovePlaying, setGroovePlaying] = useState(false);

  useEffect(() => {
    if (groovePlaying) {
      startGroovePreview(config.bpm, config.groove);
    }
  }, [config.bpm, config.groove, groovePlaying]);

  useEffect(() => {
    return () => {
      stopGroovePreview();
    };
  }, []);

  useEffect(() => {
    setActivePillar(config.mainGenre);
  }, [config.mainGenre]);

  const theme = GENRE_THEMES[config.mainGenre];
  const pillarTheme = GENRE_THEMES[activePillar];

  const allSubGenres = useMemo(
    () => Object.values(GENRE_DATABASE) as GenreSpec[],
    []
  );

  const pillarSubGenres = useMemo(
    () => allSubGenres.filter((spec) => spec.mainGenre === activePillar),
    [allSubGenres, activePillar]
  );

  const primarySpec = GENRE_DATABASE[config.subGenre];
  const secondarySpec = GENRE_DATABASE[config.blend.secondarySubGenre];

  const weightedBpm = useMemo(() => {
    if (!primarySpec || !secondarySpec) return config.bpm;
    const pRatio = config.blend.ratio / 100;
    const sRatio = 1 - pRatio;
    return Math.round(
      primarySpec.bpmRange.recommended * pRatio +
        secondarySpec.bpmRange.recommended * sRatio
    );
  }, [primarySpec, secondarySpec, config.blend.ratio, config.bpm]);

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 2400);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 2) {
      let totalInterval = 0;
      for (let i = 1; i < recent.length; i += 1) {
        totalInterval += recent[i] - recent[i - 1];
      }
      const avgMs = totalInterval / (recent.length - 1);
      const computedBpm = Math.min(220, Math.max(40, Math.round(60000 / avgMs)));
      onChangeConfig({ bpm: computedBpm });
    }
  };

  const handleToggleMood = (mood: MoodOption) => {
    const exists = config.moods.includes(mood);
    if (exists) {
      onChangeConfig({ moods: config.moods.filter((m) => m !== mood) });
    } else if (config.moods.length < 5) {
      onChangeConfig({ moods: [...config.moods, mood] });
    }
  };

  const handleIdeaSpark = async () => {
    setLoadingSparks(true);
    try {
      if (window.electronAPI?.generateSparks) {
        const goldExamples = findRelevantGoldExamples(config, learnedExamples, 2);
        const sparks = await window.electronAPI.generateSparks({
          config,
          goldExamples,
          avoidConcepts: sparkHistoryRef.current,
        });
        if (sparks && sparks.length > 0) {
          const next = sparks.slice(0, 3);
          sparkHistoryRef.current = [
            ...sparkHistoryRef.current,
            ...next.map((s) => s.title),
          ].slice(-12);
          setSparkChoices(next);
          return;
        }
      }
      const pool = IDEA_SPARKS[config.mainGenre];
      setSparkChoices(
        pool.slice(0, 3).map((text, idx) => ({
          title: `${config.subGenre} Idea #${idx + 1}`,
          concept: text,
          vibeTag: config.mainGenre,
        }))
      );
    } finally {
      setLoadingSparks(false);
    }
  };

  const handleApplyDna = async (customQuery?: string) => {
    const q = (customQuery ?? dnaQuery).trim();
    if (!q || !onApplySonicDna) return;
    setDnaLoading(true);
    setDnaAppliedLabel(null);
    try {
      const localMatch = findProducerDnaByQuery(q);
      if (localMatch) {
        onApplySonicDna(localMatch);
        setActivePillar(GENRE_DATABASE[localMatch.subGenre].mainGenre);
        setDnaAppliedLabel(`${localMatch.artistName} → ${localMatch.eraLabel}`);
        return;
      }
      if (window.electronAPI?.translateSonicDna) {
        const aiDna = await window.electronAPI.translateSonicDna({ query: q, config });
        onApplySonicDna(aiDna);
        setActivePillar(GENRE_DATABASE[aiDna.subGenre].mainGenre);
        setDnaAppliedLabel(`AI DNA → ${aiDna.subGenre} (${aiDna.bpm} BPM)`);
      }
    } finally {
      setDnaLoading(false);
    }
  };

  return (
    <section className="studio-rack space-y-5 rounded-2xl p-5">
      {/* Sonic DNA / Producer Reference Translator */}
      {onApplySonicDna && (
        <div className="rounded-xl border border-fuchsia-500/30 bg-gradient-to-r from-fuchsia-500/8 via-indigo-500/8 to-cyan-500/8 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-fuchsia-400" />
              <span className="font-mono text-[11px] font-bold tracking-wider text-white uppercase">
                Sonic DNA &amp; Clona Vibe da Reference (Artista o Descrizione Traccia)
              </span>
            </div>
            {dnaAppliedLabel && (
              <span className="font-mono text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                Caricato: {dnaAppliedLabel} (zero nomi nel prompt)
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={dnaQuery}
              onChange={(e) => setDnaQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyDna();
                }
              }}
              placeholder="Es. Ben Böhmer, Carl Cox, King Tubby, Tale Of Us, Charlotte de Witte..."
              className="flex-1 min-w-[220px] rounded-xl border border-[#1E2433] bg-[#08090C] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-fuchsia-400/60"
            />
            <button
              type="button"
              onClick={() => handleApplyDna()}
              disabled={dnaLoading || !dnaQuery.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {dnaLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{dnaLoading ? 'Analisi DNA...' : 'Traduci Sound'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRODUCER_DNA_DATABASE.slice(0, 10).map((sig) => (
              <button
                key={sig.id}
                type="button"
                onClick={() => {
                  setDnaQuery(sig.artistName);
                  handleApplyDna(sig.artistName);
                }}
                className="rounded-lg border border-[#1E2433] bg-[#08090C]/90 hover:border-fuchsia-400/50 px-2 py-1 text-[10px] font-medium text-slate-300 hover:text-fuchsia-200 transition-colors cursor-pointer"
              >
                {sig.artistName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2433] pb-3.5">
        <div className="flex items-center gap-2.5">
          <Disc3 className={`h-5 w-5 ${theme.text}`} />
          <div>
            <h2 className="text-sm font-bold tracking-wider text-slate-100 uppercase">
              Genre &amp; Core Architecture
            </h2>
            <p className="font-mono text-[11px] text-slate-400">
              {config.mainGenre} → {config.subGenre} · {config.bpm} BPM ·{' '}
              {config.key}
            </p>
          </div>
        </div>
        <span
          className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold ${theme.pillActive}`}
        >
          REC {primarySpec.bpmRange.min}–{primarySpec.bpmRange.max} BPM
        </span>
      </div>

      {/* 5 Main Pillar Tabs */}
      <div className="grid grid-cols-5 gap-1.5 rounded-xl border border-[#1E2433] bg-[#08090C] p-1.5">
        {MAIN_GENRES.map((pillar) => {
          const isViewing = activePillar === pillar;
          const isCurrent = config.mainGenre === pillar;
          const pTheme = GENRE_THEMES[pillar];
          return (
            <button
              key={pillar}
              type="button"
              onClick={() => setActivePillar(pillar)}
              className={`relative rounded-lg px-2 py-2 text-xs font-bold tracking-wide transition-all ${
                isViewing
                  ? `${pTheme.pillActive} border`
                  : 'border border-transparent text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
              }`}
            >
              <span>{pillar}</span>
              {isCurrent && (
                <span
                  className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                  style={{ backgroundColor: pTheme.accentHex }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Subgenre Grid */}
      <div className="grid max-h-[270px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
        {pillarSubGenres.map((spec) => {
          const isSelected = config.subGenre === spec.subGenre;
          return (
            <button
              key={spec.subGenre}
              type="button"
              onClick={() => onSelectSubGenre(spec.subGenre)}
              className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                isSelected
                  ? `${pillarTheme.border} ${pillarTheme.bgSoft}`
                  : 'border-[#1E2433] bg-[#08090C]/75 hover:border-slate-600 hover:bg-[#141822]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      isSelected ? 'text-white' : 'text-slate-200'
                    }`}
                  >
                    {spec.subGenre}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                      isSelected
                        ? `${pillarTheme.pillActive} border`
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {spec.bpmRange.min}–{spec.bpmRange.max}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                  {spec.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Dynamic Genre Blender Card */}
      <div className="rounded-xl border border-[#1E2433] bg-[#08090C]/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Blend className={`h-4 w-4 ${theme.text}`} />
            <div>
              <h3 className="text-xs font-bold tracking-wide text-slate-200 uppercase">
                Dynamic Genre Blender
              </h3>
              <p className="text-[11px] text-slate-400">
                Fuse {config.subGenre} with any of the 47 subgenres
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={config.blend.enabled}
            onClick={() =>
              onChangeConfig({
                blend: { ...config.blend, enabled: !config.blend.enabled },
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
              config.blend.enabled
                ? `${theme.border} ${theme.bgSoft}`
                : 'border-[#263044] bg-[#10131A]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 translate-y-0.5 rounded-full transition-transform ${
                config.blend.enabled ? 'translate-x-5' : 'translate-x-1'
              }`}
              style={{
                backgroundColor: config.blend.enabled
                  ? theme.accentHex
                  : '#64748b',
              }}
            />
          </button>
        </div>

        {config.blend.enabled && (
          <div className="mt-4 grid gap-4 border-t border-[#1E2433] pt-3.5 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Secondary Subgenre
              </label>
              <select
                value={config.blend.secondarySubGenre}
                onChange={(e) =>
                  onChangeConfig({
                    blend: {
                      ...config.blend,
                      secondarySubGenre: e.target.value as SubGenre,
                    },
                  })
                }
                className={`w-full rounded-lg border border-[#1E2433] bg-[#10131A] px-3 py-2 text-xs text-slate-100 outline-none ${theme.ring}`}
              >
                {MAIN_GENRES.map((mg) => (
                  <optgroup key={mg} label={mg}>
                    {allSubGenres
                      .filter((s) => s.mainGenre === mg)
                      .map((s) => (
                        <option key={s.subGenre} value={s.subGenre}>
                          {s.subGenre} ({s.bpmRange.recommended} BPM)
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-semibold">
                <span className="text-slate-400 uppercase">
                  Ratio: {config.blend.ratio}% / {100 - config.blend.ratio}%
                </span>
                <button
                  type="button"
                  onClick={() => onChangeConfig({ bpm: weightedBpm })}
                  title="Apply blended BPM"
                  className={`${theme.text} hover:underline`}
                >
                  Blend BPM: {weightedBpm}
                </button>
              </div>
              <input
                type="range"
                min={10}
                max={90}
                step={5}
                value={config.blend.ratio}
                onChange={(e) =>
                  onChangeConfig({
                    blend: {
                      ...config.blend,
                      ratio: Number(e.target.value),
                    },
                  })
                }
                className="w-full cursor-pointer accent-cyan-400"
                style={{ accentColor: theme.accentHex }}
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
                <span>10% Primary</span>
                <span>50/50</span>
                <span>90% Primary</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tempo (BPM) & Key / Scale */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* BPM Control */}
        <div className="rounded-xl border border-[#1E2433] bg-[#08090C]/80 p-3.5 md:col-span-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className={`h-4 w-4 ${theme.text}`} />
              <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                Tempo (BPM)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={40}
                max={220}
                value={config.bpm}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    onChangeConfig({
                      bpm: Math.min(220, Math.max(40, Math.round(val))),
                    });
                  }
                }}
                className={`w-16 rounded-lg border border-[#1E2433] bg-[#10131A] px-2 py-1 text-center font-mono text-xs font-bold text-white outline-none ${theme.ring}`}
              />
              <button
                type="button"
                onClick={handleTapTempo}
                className="rounded-lg border border-[#1E2433] bg-[#10131A] px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-white active:scale-95"
              >
                Tap Tempo
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ bpm: primarySpec.bpmRange.recommended })
                }
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${theme.pillActive}`}
              >
                Auto BPM
              </button>
              <button
                type="button"
                onClick={() => {
                  if (groovePlaying) {
                    stopGroovePreview();
                    setGroovePlaying(false);
                  } else {
                    startGroovePreview(config.bpm, config.groove);
                    setGroovePlaying(true);
                  }
                }}
                title="Ascolta anteprima groove Web Audio al BPM selezionato"
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                  groovePlaying
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-[#1E2433] bg-[#10131A] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200'
                }`}
              >
                {groovePlaying ? (
                  <>
                    <Square className="h-3 w-3" />
                    Stop
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />
                    Groove
                  </>
                )}
              </button>
            </div>
          </div>
          <input
            type="range"
            min={60}
            max={200}
            value={Math.min(200, Math.max(60, config.bpm))}
            onChange={(e) => onChangeConfig({ bpm: Number(e.target.value) })}
            className="w-full cursor-pointer"
            style={{ accentColor: theme.accentHex }}
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>60</span>
            <span>100</span>
            <span>128</span>
            <span>140</span>
            <span>175</span>
            <span>200</span>
          </div>
        </div>

        {/* Key / Scale Dropdown + Camelot Wheel + Audio Preview */}
        <div className="rounded-xl border border-[#1E2433] bg-[#08090C]/80 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
              <KeyRound className={`h-4 w-4 ${theme.text}`} />
              <span>Key · Camelot</span>
            </label>
            <button
              type="button"
              onClick={() => playKeyPreview(config.key)}
              title="Ascolta pad + sub-bass della tonalità selezionata"
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E2433] bg-[#10131A] hover:border-cyan-500/40 px-2 py-0.5 font-mono text-[10px] text-cyan-300 cursor-pointer"
            >
              <Volume2 className="h-3 w-3" />
              Ascolta
            </button>
          </div>
          <select
            value={config.key}
            onChange={(e) =>
              onChangeConfig({ key: e.target.value as KeyOption })
            }
            className={`w-full rounded-lg border border-[#1E2433] bg-[#10131A] px-3 py-2 font-mono text-xs text-slate-100 outline-none ${theme.ring}`}
          >
            {KEY_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {getCamelotLabel(k)}
              </option>
            ))}
          </select>
          <p className="mt-2 font-mono text-[10px] text-slate-500">
            {getCompatibleCamelotCodes(config.key).length > 0
              ? `Mix compatibili: ${getCompatibleCamelotCodes(config.key).join(', ')}`
              : `Default: ${getCamelotLabel(primarySpec.defaultKey)}`}
          </p>
        </div>
      </div>

      {/* Energy & Track Length */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Energy Pills */}
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <Flame className={`h-3.5 w-3.5 ${theme.text}`} />
            <span>Energy Level</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ENERGY_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeConfig({ energy: lvl })}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  config.energy === lvl
                    ? theme.pillActive
                    : 'border-[#1E2433] bg-[#08090C] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Track Length Pills */}
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <Clock className={`h-3.5 w-3.5 ${theme.text}`} />
            <span>Track Length</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TRACK_LENGTHS.map((tl) => (
              <button
                key={tl.id}
                type="button"
                onClick={() => onChangeConfig({ trackLength: tl.id })}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  config.trackLength === tl.id
                    ? theme.pillActive
                    : 'border-[#1E2433] bg-[#08090C] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                <span>{tl.label}</span>{' '}
                <span className="font-mono text-[10px] opacity-80">
                  {tl.duration}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Groove Feel Pills */}
      <div>
        <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          <Waves className={`h-3.5 w-3.5 ${theme.text}`} />
          <span>Groove Feel</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GROOVE_FEELS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onChangeConfig({ groove: g })}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                config.groove === g
                  ? theme.pillActive
                  : 'border-[#1E2433] bg-[#08090C] text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Mood Multi-Select Chips (max 5) */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <Music2 className={`h-3.5 w-3.5 ${theme.text}`} />
            <span>Mood &amp; Atmosphere</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            {config.moods.length}/5 selected
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MOOD_OPTIONS.map((mood) => {
            const active = config.moods.includes(mood);
            const atLimit = !active && config.moods.length >= 5;
            return (
              <button
                key={mood}
                type="button"
                disabled={atLimit}
                onClick={() => handleToggleMood(mood)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                  active
                    ? theme.pillActive
                    : atLimit
                      ? 'cursor-not-allowed border-[#1E2433]/60 bg-[#08090C]/40 text-slate-600'
                      : 'border-[#1E2433] bg-[#08090C] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {mood}
              </button>
            );
          })}
        </div>
      </div>

      {/* Track Concept / Vibe Brief */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <Lightbulb className={`h-3.5 w-3.5 ${theme.text}`} />
            <span>Track Concept / Vibe Brief</span>
          </label>
          <button
            type="button"
            onClick={handleIdeaSpark}
            disabled={loadingSparks}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50 ${theme.pillActive}`}
          >
            {loadingSparks ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Sparkles className="h-3 w-3" />
            )}
            <span>{loadingSparks ? 'Generazione 3 idee...' : 'Idea Spark (3 AI)'}</span>
          </button>
        </div>

        {sparkChoices.length > 0 && (
          <div className="mb-3 grid grid-cols-1 md:grid-cols-3 gap-2">
            {sparkChoices.map((choice, idx) => {
              const selected = config.concept.trim() === choice.concept.trim();
              return (
                <button
                  key={`${choice.title}-${idx}`}
                  type="button"
                  onClick={() => onChangeConfig({ concept: choice.concept })}
                  className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                    selected
                      ? `${theme.pillActive}`
                      : 'border-[#1E2433] bg-[#08090C] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-bold text-white truncate">
                      {choice.title}
                    </span>
                    <span className="font-mono text-[9px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-1.5 py-0.5 rounded shrink-0">
                      {choice.vibeTag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug line-clamp-3">
                    {choice.concept}
                  </p>
                </button>
              );
            })}
          </div>
        )}
        <textarea
          rows={2}
          value={config.concept}
          onChange={(e) => onChangeConfig({ concept: e.target.value })}
          placeholder="Describe the sonic narrative, venue, or emotional arc (e.g. '4AM concrete warehouse, hypnotic modular tension, strobes through smoke')..."
          className={`w-full resize-none rounded-xl border border-[#1E2433] bg-[#08090C] px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 outline-none ${theme.ring}`}
        />
      </div>
    </section>
  );
};
