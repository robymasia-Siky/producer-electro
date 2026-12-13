import React, { useState } from 'react';
import {
  Activity,
  Ban,
  Clock,
  Globe,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Music2,
  Power,
  Sliders,
  Sparkles,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import { findRelevantGoldExamples } from '../utils/learningEngine.ts';
import {
  formatDurationMmSs,
  getEffectiveDurationSec,
  getSunoSettings,
  INTRO_STYLE_OPTIONS,
  suggestSunoSettings,
} from '../utils/producerBrain.ts';
import type {
  ArrangementSectionId,
  ChoirMode,
  InstrumentFxOption,
  LanguageOption,
  LearnedExample,
  LyricSparkOption,
  ProducerConfig,
  SunoAdvancedSettings,
  VocalChopStyle,
  VocalFxOption,
  VocalGender,
  VocalMode,
} from '../types/producer.ts';

interface ArrangementVocalRackProps {
  config: ProducerConfig;
  onChangeConfig: (patch: Partial<ProducerConfig>) => void;
  learnedExamples?: LearnedExample[];
}

const VOCAL_MODE_OPTIONS: { value: VocalMode; label: string }[] = [
  { value: 'instrumental', label: 'Instrumental' },
  { value: 'hooks', label: 'Vocal Hooks' },
  { value: 'full-lyrics', label: 'Full Lyrics' },
];

const VOCAL_STYLE_PRESETS = [
  'Soulful Diva',
  'Hypnotic Whisper',
  'Vocoder Robot',
  'Roots Dub Chant',
  'Ethereal Soprano',
];

const CHOIR_OPTIONS: { value: ChoirMode; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'gospel-house', label: 'Gospel House' },
  { value: 'ethereal-trance', label: 'Ethereal Trance' },
  { value: 'dark-gregorian', label: 'Dark Gregorian' },
  { value: 'dub-harmony', label: 'Dub Harmony' },
  { value: 'rave-crowd', label: 'Rave Crowd' },
];

const LANGUAGES: LanguageOption[] = [
  'English',
  'Italiano',
  'Español',
  'Français',
  'Deutsch',
  'Português',
  'Jamaican Patois',
  'Japanese',
  'Arabic',
];

const VOCAL_CHOP_OPTIONS: { value: VocalChopStyle; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'gated-stutter', label: 'Gated Stutter' },
  { value: 'formant-shifted', label: 'Formant Shifted' },
  { value: 'reverse-swells', label: 'Reverse Swells' },
  { value: 'micro-sliced', label: 'Micro-Sliced' },
];

const VOCAL_FX_OPTIONS: VocalFxOption[] = [
  'Dub Tape Delay',
  'Huge Shimmer Reverb',
  'Vocoder / Talkbox',
  'Telephone Bandpass',
  'Pitch-Down -12st',
  'Bitcrush / Distortion',
  'Auto-Tune Robotic',
  'Breathy Whisper Layer',
  'Formant Shift',
  'Stereo Doubler',
  'Slapback Echo',
  'Spring Reverb Splash',
  'Filter Megaphone',
  'Reverse Reverb Swell',
];

const INSTRUMENT_FX_OPTIONS: InstrumentFxOption[] = [
  'Filter Sweep / LFO',
  'Granular Freeze',
  'Step-Arpeggiator',
  'Tape Wobble',
  'Shimmer Wash',
  'Acid Resonance',
  'Sidechain Gate',
  'Vinyl Crackle Layer',
  'Ping-Pong Delay',
  'Phaser / Flanger Sweep',
  'Chorus Analog Ensemble',
  'Ring Modulator',
  'Bitcrush Lo-Fi',
  'Transient Shaper',
  'Stereo Widener',
  'Dub Spring Tank',
];

export const ArrangementVocalRack: React.FC<ArrangementVocalRackProps> = ({
  config,
  onChangeConfig,
  learnedExamples = [],
}) => {
  const [lyricSparks, setLyricSparks] = useState<LyricSparkOption[]>([]);
  const [loadingLyrics, setLoadingLyrics] = useState(false);

  const enabledSections = config.arrangement.filter((s) => s.enabled);
  const suno = getSunoSettings(config);
  const effectiveDurationSec = getEffectiveDurationSec(config);

  const updateSuno = (patch: Partial<SunoAdvancedSettings>) => {
    onChangeConfig({
      sunoSettings: {
        ...suno,
        ...patch,
      },
    });
  };

  const handleGenerateLyricSparks = async () => {
    setLoadingLyrics(true);
    try {
      if (window.electronAPI?.generateLyricSparks) {
        const goldExamples = findRelevantGoldExamples(config, learnedExamples, 2);
        const res = await window.electronAPI.generateLyricSparks({
          config,
          goldExamples,
        });
        if (res && res.length > 0) {
          setLyricSparks(res.slice(0, 3));
          return;
        }
      }
      setLyricSparks([
        {
          title: 'Club Hook',
          styleTag: config.primaryLanguage,
          lyrics: `[Pre-Drop]\nFeel the frequency rise\n\n[Vocal Hook]\nLose yourself in the night`,
        },
        {
          title: 'Peak Mantra',
          styleTag: config.subGenre,
          lyrics: `[Build-up]\nStep inside the sound\n\n[Drop]\nPulse in the machine`,
        },
        {
          title: 'Breakdown Line',
          styleTag: 'Atmospheric',
          lyrics: `[Breakdown]\nEchoes through the horizon\n\n[Vocal Hook]\nAwaken the light within`,
        },
      ]);
    } finally {
      setLoadingLyrics(false);
    }
  };

  const toggleSection = (id: ArrangementSectionId) => {
    const next = config.arrangement.map((sec) =>
      sec.id === id ? { ...sec, enabled: !sec.enabled } : sec,
    );
    onChangeConfig({ arrangement: next });
  };

  const setSectionEnergy = (id: ArrangementSectionId, energy: number) => {
    const next = config.arrangement.map((sec) =>
      sec.id === id ? { ...sec, energy, enabled: true } : sec,
    );
    onChangeConfig({ arrangement: next });
  };

  const toggleVocalFx = (fx: VocalFxOption) => {
    const exists = config.vocalFx.includes(fx);
    const next = exists ? config.vocalFx.filter((item) => item !== fx) : [...config.vocalFx, fx];
    onChangeConfig({ vocalFx: next });
  };

  const toggleInstrumentFx = (fx: InstrumentFxOption) => {
    const exists = config.instrumentFx.includes(fx);
    const next = exists
      ? config.instrumentFx.filter((item) => item !== fx)
      : [...config.instrumentFx, fx];
    onChangeConfig({ instrumentFx: next });
  };

  // Build SVG polyline points for the energy curve
  const svgWidth = 600;
  const svgHeight = 96;
  const padX = 28;
  const padY = 14;
  const innerW = svgWidth - padX * 2;
  const innerH = svgHeight - padY * 2;

  const curvePoints = enabledSections.map((sec, idx) => {
    const x =
      enabledSections.length === 1
        ? svgWidth / 2
        : padX + (idx / (enabledSections.length - 1)) * innerW;
    const norm = (sec.energy - 1) / 9;
    const y = padY + innerH - norm * innerH;
    return { x, y, sec };
  });

  const polylineStr = curvePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr =
    curvePoints.length > 0
      ? `${curvePoints[0].x},${svgHeight - padY} ${polylineStr} ${
          curvePoints[curvePoints.length - 1].x
        },${svgHeight - padY}`
      : '';

  return (
    <section className="studio-rack rounded-2xl p-5 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#1E2433] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/30">
            <Layers className="h-4 w-4 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
              Arrangement, Vocals &amp; FX
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Energy arc, section dynamics, vocal architecture &amp; modulation FX
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-[#0B0E14] border border-[#1E2433] px-2.5 py-1 font-mono text-[11px] text-indigo-300">
          <Activity className="h-3 w-3 text-indigo-400" />
          {enabledSections.length}/{config.arrangement.length} SECTIONS
        </span>
      </div>

      {/* Intro Style Selector (Anti-Repeat Opening) */}
      <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
            Stile di Intro (Apertura Brano)
          </span>
          <span className="text-[11px] text-slate-400">
            Evita intro ripetitive su Suno: varia l&apos;attacco dei primi 15-30s
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {INTRO_STYLE_OPTIONS.map((opt) => {
            const active = (config.introStyle ?? 'auto') === opt.id;
            const disabled = opt.id === 'vocal-whisper' && config.vocalMode === 'instrumental';
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => onChangeConfig({ introStyle: opt.id })}
                title={opt.description}
                className={`text-left px-2.5 py-2 rounded-lg border transition-all text-xs cursor-pointer ${
                  disabled
                    ? 'opacity-40 cursor-not-allowed bg-[#0B0E14] border-[#1E2433] text-slate-500'
                    : active
                      ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-100 shadow-[0_0_12px_-4px_rgba(34,211,238,0.4)]'
                      : 'bg-[#0B0E14] border-[#1E2433] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="font-semibold truncate">{opt.label}</div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{opt.description}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Visual Energy Curve */}
      <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Visual Energy Curve
          </span>
          <span className="font-mono text-[10px] text-cyan-400">
            {enabledSections.length > 0
              ? `PEAK ${Math.max(...enabledSections.map((s) => s.energy))}/10`
              : 'NO ACTIVE SECTIONS'}
          </span>
        </div>

        {enabledSections.length > 0 ? (
          <div className="space-y-2">
            <div className="relative w-full h-24">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
              >
                <defs>
                  <linearGradient id="energyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="energyStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="50%" stopColor="#818cf8" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                {/* Horizontal grid lines */}
                {[0.25, 0.5, 0.75].map((ratio) => (
                  <line
                    key={ratio}
                    x1={padX}
                    x2={svgWidth - padX}
                    y1={padY + innerH * ratio}
                    y2={padY + innerH * ratio}
                    stroke="#1E2433"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                ))}
                {curvePoints.length > 1 && (
                  <>
                    <polygon points={areaStr} fill="url(#energyAreaGrad)" />
                    <polyline
                      fill="none"
                      stroke="url(#energyStrokeGrad)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylineStr}
                    />
                  </>
                )}
                {curvePoints.map(({ x, y, sec }) => (
                  <g key={sec.id}>
                    <circle
                      cx={x}
                      cy={y}
                      r="5"
                      fill="#08090C"
                      stroke="#22d3ee"
                      strokeWidth="2.5"
                    />
                  </g>
                ))}
              </svg>
            </div>

            {/* Section Bar Readout */}
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${enabledSections.length}, minmax(0, 1fr))`,
              }}
            >
              {enabledSections.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-md bg-[#0E131D] border border-[#1E2433] px-1.5 py-1 text-center"
                >
                  <div className="text-[10px] font-medium text-slate-300 truncate">
                    {sec.label}
                  </div>
                  <div className="font-mono text-[10px] text-cyan-400">E{sec.energy}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center font-mono text-xs text-slate-500">
            Enable at least one arrangement section below to render the track energy arc.
          </div>
        )}
      </div>

      {/* Arrangement Sections */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Arrangement Sections
          </h3>
          <span className="font-mono text-[10px] text-slate-500">
            TOGGLE &amp; ENERGY (1–10)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {config.arrangement.map((sec) => (
            <div
              key={sec.id}
              className={`rounded-xl border px-3 py-2.5 transition-all ${
                sec.enabled
                  ? 'bg-[#0E131D] border-indigo-500/30'
                  : 'bg-[#090B10]/70 border-[#1E2433] opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  <span
                    className={`h-2 w-2 rounded-full transition-all ${
                      sec.enabled
                        ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                        : 'bg-slate-700'
                    }`}
                  />
                  <span className="text-xs font-semibold text-slate-100">{sec.label}</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={sec.energy}
                    onChange={(e) => setSectionEnergy(sec.id, Number(e.target.value))}
                    aria-label={`${sec.label} energy`}
                    className="w-24 accent-cyan-400 cursor-pointer"
                  />
                  <span className="w-7 text-right font-mono text-xs font-semibold text-cyan-300">
                    {sec.energy}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    aria-pressed={sec.enabled}
                    className={`rounded-md border p-1 transition-colors cursor-pointer ${
                      sec.enabled
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                        : 'bg-[#121620] border-[#1E2433] text-slate-500 hover:text-slate-300'
                    }`}
                    title={sec.enabled ? 'Disable section' : 'Enable section'}
                  >
                    <Power className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Vocal Mode Segmented Control */}
      <div className="space-y-4 pt-2 border-t border-[#1E2433]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {config.vocalMode === 'instrumental' ? (
              <MicOff className="h-4 w-4 text-slate-400" />
            ) : (
              <Mic className="h-4 w-4 text-cyan-400" />
            )}
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Vocal Architecture
            </h3>
          </div>

          <div className="inline-flex rounded-xl bg-[#08090C] border border-[#1E2433] p-1">
            {VOCAL_MODE_OPTIONS.map((opt) => {
              const active = config.vocalMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeConfig({ vocalMode: opt.value })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Vocal Controls (when not instrumental) */}
        {config.vocalMode !== 'instrumental' && (
          <div className="rounded-xl bg-[#0B0E15] border border-cyan-500/20 p-4 space-y-5">
            {/* Vocal Gender */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Vocal Gender (Suno)
              </label>
              <div className="inline-flex rounded-lg bg-[#08090C] border border-[#1E2433] p-0.5">
                {(['auto', 'male', 'female'] as VocalGender[]).map((g) => {
                  const active = suno.vocalGender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateSuno({ vocalGender: g })}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vocal Style */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Vocal Style &amp; Timbre
              </label>
              <input
                type="text"
                value={config.vocalStyle}
                onChange={(e) => onChangeConfig({ vocalStyle: e.target.value })}
                placeholder="e.g. Soulful Diva, Hypnotic Whisper, Vocoder Robot..."
                className="w-full rounded-lg bg-[#08090C] border border-[#1E2433] focus:border-cyan-400/60 focus:outline-none px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {VOCAL_STYLE_PRESETS.map((preset) => {
                  const selected = config.vocalStyle === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChangeConfig({ vocalStyle: preset })}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                          : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Choirs & Multilingual Mix */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Choirs */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Users className="h-3.5 w-3.5 text-indigo-400" />
                  Choirs &amp; Harmonies
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CHOIR_OPTIONS.map((opt) => {
                    const active = config.choirMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeConfig({ choirMode: opt.value })}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                            : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multilingual Mix */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Globe className="h-3.5 w-3.5 text-emerald-400" />
                  Multilingual Mix
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block font-mono text-[10px] text-slate-500 mb-1">
                      PRIMARY
                    </span>
                    <select
                      value={config.primaryLanguage}
                      onChange={(e) =>
                        onChangeConfig({ primaryLanguage: e.target.value as LanguageOption })
                      }
                      className="w-full rounded-lg bg-[#08090C] border border-[#1E2433] focus:border-cyan-400/60 focus:outline-none px-2.5 py-1.5 text-xs text-slate-100"
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] text-slate-500 mb-1">
                      SECONDARY
                    </span>
                    <select
                      value={config.secondaryLanguage}
                      onChange={(e) =>
                        onChangeConfig({
                          secondaryLanguage: e.target.value as LanguageOption | 'None',
                        })
                      }
                      className="w-full rounded-lg bg-[#08090C] border border-[#1E2433] focus:border-cyan-400/60 focus:outline-none px-2.5 py-1.5 text-xs text-slate-100"
                    >
                      <option value="None">None</option>
                      {LANGUAGES.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Vocal Chops */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Vocal Chops
              </label>
              <div className="flex flex-wrap gap-1.5">
                {VOCAL_CHOP_OPTIONS.map((opt) => {
                  const active = config.vocalChops === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeConfig({ vocalChops: opt.value })}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                          : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vocal FX */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                Vocal FX Chain
              </label>
              <div className="flex flex-wrap gap-1.5">
                {VOCAL_FX_OPTIONS.map((fx) => {
                  const active = config.vocalFx.includes(fx);
                  return (
                    <button
                      key={fx}
                      type="button"
                      onClick={() => toggleVocalFx(fx)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.12)]'
                          : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {fx}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Lyrics */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Custom Lyrics / Hook Lines (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-500">
                    {config.customLyrics.length} chars
                  </span>
                  <button
                    type="button"
                    onClick={handleGenerateLyricSparks}
                    disabled={loadingLyrics}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {loadingLyrics ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    <span>
                      {loadingLyrics ? 'Generazione 3 testi...' : 'AI Lyrics Spark (3 Scelte)'}
                    </span>
                  </button>
                </div>
              </div>

              {lyricSparks.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {lyricSparks.map((opt, idx) => {
                    const selected = config.customLyrics.trim() === opt.lyrics.trim();
                    return (
                      <button
                        key={`${opt.title}-${idx}`}
                        type="button"
                        onClick={() => onChangeConfig({ customLyrics: opt.lyrics })}
                        className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                          selected
                            ? 'border-indigo-400 bg-indigo-500/15'
                            : 'border-[#1E2433] bg-[#08090C] hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[11px] font-bold text-white truncate">
                            {opt.title}
                          </span>
                          <span className="font-mono text-[9px] text-indigo-300 bg-indigo-500/10 border border-indigo-500/25 px-1.5 py-0.5 rounded shrink-0">
                            {opt.styleTag}
                          </span>
                        </div>
                        <pre className="font-mono text-[10px] text-slate-300 whitespace-pre-wrap line-clamp-4 leading-snug">
                          {opt.lyrics}
                        </pre>
                      </button>
                    );
                  })}
                </div>
              )}

              <textarea
                rows={4}
                value={config.customLyrics}
                onChange={(e) => onChangeConfig({ customLyrics: e.target.value })}
                placeholder="Write custom hook lines, chants, or full verses with [Verse], [Build-up], [Drop] cues..."
                className="w-full rounded-lg bg-[#08090C] border border-[#1E2433] focus:border-cyan-400/60 focus:outline-none px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 resize-y"
              />
            </div>
          </div>
        )}
      </div>

      {/* Instrumental FX (always visible) */}
      <div className="space-y-2.5 pt-2 border-t border-[#1E2433]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Instrumental FX &amp; Modulation
            </h3>
          </div>
          <span className="font-mono text-[10px] text-slate-500">
            {config.instrumentFx.length} SELECTED
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {INSTRUMENT_FX_OPTIONS.map((fx) => {
            const active = config.instrumentFx.includes(fx);
            return (
              <button
                key={fx}
                type="button"
                onClick={() => toggleInstrumentFx(fx)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 border-amber-400/45 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.12)]'
                    : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Music2 className="h-3 w-3 opacity-70" />
                {fx}
              </button>
            );
          })}
        </div>
      </div>

      {/* Suno v6 Engine Controls */}
      {config.targetPlatform === 'suno' && (
        <div className="space-y-4 pt-2 border-t border-[#1E2433]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-400" />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Suno v6 Engine Controls
                </h3>
                <p className="font-mono text-[10px] text-slate-400">
                  Vocal Gender · Duration · Max Mode · Weirdness · Style Influence · Variety · Personalize
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeConfig({ sunoSettings: suggestSunoSettings(config) })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 transition-colors cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              Auto-Tune da Genere
            </button>
          </div>

          <div className="rounded-xl bg-[#0B0E15] border border-[#1E2433] p-4 space-y-4">
            {/* Top Row: Vocal Gender, Max Mode, Personalize */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Vocal Gender */}
              <div className="space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Vocal Gender
                </span>
                <div className="grid grid-cols-3 rounded-lg bg-[#08090C] border border-[#1E2433] p-0.5">
                  {(['auto', 'male', 'female'] as VocalGender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateSuno({ vocalGender: g })}
                      className={`rounded-md py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                        suno.vocalGender === g
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Max Mode */}
              <div className="space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Max Mode
                </span>
                <button
                  type="button"
                  onClick={() => updateSuno({ maxMode: !suno.maxMode })}
                  aria-pressed={suno.maxMode}
                  className={`w-full flex items-center justify-between rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                    suno.maxMode
                      ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                      : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-3 w-3" />
                    Max Mode
                  </span>
                  <span className="font-mono text-[10px]">{suno.maxMode ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {/* Personalize */}
              <div className="space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Personalize
                </span>
                <button
                  type="button"
                  onClick={() => updateSuno({ personalize: !suno.personalize })}
                  aria-pressed={suno.personalize}
                  className={`w-full flex items-center justify-between rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                    suno.personalize
                      ? 'bg-indigo-500/20 border-indigo-400/45 text-indigo-200'
                      : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>Personalize</span>
                  <span className="font-mono text-[10px]">{suno.personalize ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>

            {/* Duration Slider */}
            <div className="space-y-1.5 pt-2 border-t border-[#161B26]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  Duration
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateSuno({
                        durationSec: suno.durationSec === null ? effectiveDurationSec : null,
                      })
                    }
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                      suno.durationSec === null
                        ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                        : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {suno.durationSec === null ? 'AUTO (FROM LENGTH)' : 'CUSTOM'}
                  </button>
                  <span className="font-mono text-xs font-bold text-cyan-300 min-w-[38px] text-right">
                    {formatDurationMmSs(effectiveDurationSec)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={60}
                max={480}
                step={15}
                value={effectiveDurationSec}
                onChange={(e) => updateSuno({ durationSec: Number(e.target.value) })}
                aria-label="Suno Duration"
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* 3 Suno Percentage Sliders: Weirdness, Style Influence, Variety */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#161B26]">
              {/* Weirdness */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-200">Weirdness</span>
                  <span className="font-mono text-[11px] font-bold text-amber-300">
                    {suno.weirdness}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={suno.weirdness}
                  onChange={(e) => updateSuno({ weirdness: Number(e.target.value) })}
                  aria-label="Weirdness"
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <span className="block font-mono text-[10px] text-slate-400">
                  {suno.weirdness >= 56
                    ? 'Experimental results'
                    : suno.weirdness >= 26
                      ? 'Balanced creativity'
                      : 'Safe & predictable'}
                </span>
              </div>

              {/* Style Influence */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-200">Style Influence</span>
                  <span className="font-mono text-[11px] font-bold text-cyan-300">
                    {suno.styleInfluence}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={suno.styleInfluence}
                  onChange={(e) => updateSuno({ styleInfluence: Number(e.target.value) })}
                  aria-label="Style Influence"
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <span className="block font-mono text-[10px] text-slate-400">
                  {suno.styleInfluence <= 35
                    ? 'Loose'
                    : suno.styleInfluence <= 70
                      ? 'Balanced'
                      : 'Strict adherence'}
                </span>
              </div>

              {/* Variety */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-200">Variety</span>
                  <span className="font-mono text-[11px] font-bold text-emerald-300">
                    {suno.variety}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={suno.variety}
                  onChange={(e) => updateSuno({ variety: Number(e.target.value) })}
                  aria-label="Variety"
                  className="w-full accent-emerald-400 cursor-pointer"
                />
                <span className="block font-mono text-[10px] text-slate-400">
                  {suno.variety <= 25
                    ? 'Exact style'
                    : suno.variety <= 65
                      ? 'Moderate variation'
                      : 'High variety'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exclude / Negative Prompt */}
      <div className="space-y-2 pt-2 border-t border-[#1E2433]">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200">
          <Ban className="h-4 w-4 text-rose-400" />
          Exclude / Negative Prompt
        </label>
        <input
          type="text"
          value={config.excludeStyles}
          onChange={(e) => onChangeConfig({ excludeStyles: e.target.value })}
          placeholder="e.g. cheesy EDM drops, acoustic guitar, country twang, muddy low-end..."
          className="w-full rounded-lg bg-[#08090C] border border-[#1E2433] focus:border-rose-400/60 focus:outline-none px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
        />
      </div>
    </section>
  );
};
