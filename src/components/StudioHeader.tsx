import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Cpu,
  GitCompare,
  History,
  MessageSquare,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { PRO_PRESETS, type ProducerPreset } from '../data/presets.ts';
import type {
  MainGenre,
  OllamaStatus,
  ProducerConfig,
} from '../types/producer.ts';

interface StudioHeaderProps {
  config: ProducerConfig;
  onChangeConfig: (patch: Partial<ProducerConfig>) => void;
  ollamaStatus: OllamaStatus | null;
  onOpenOllamaModal: () => void;
  onApplyPreset: (preset: ProducerPreset) => void;
  onOpenHistory: () => void;
  historyCount: number;
  onOpenAB: () => void;
  abCount: number;
  onOpenChat: () => void;
}

const GENRE_ACCENTS: Record<
  MainGenre,
  {
    text: string;
    border: string;
    bgSoft: string;
    glow: string;
    pillActive: string;
  }
> = {
  House: {
    text: 'text-amber-400',
    border: 'border-amber-500/40',
    bgSoft: 'bg-amber-500/10',
    glow: 'shadow-[0_0_20px_-4px_rgba(245,158,11,0.45)]',
    pillActive: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
  },
  Techno: {
    text: 'text-cyan-400',
    border: 'border-cyan-500/40',
    bgSoft: 'bg-cyan-500/10',
    glow: 'shadow-[0_0_20px_-4px_rgba(6,182,212,0.45)]',
    pillActive: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50',
  },
  Dub: {
    text: 'text-emerald-400',
    border: 'border-emerald-500/40',
    bgSoft: 'bg-emerald-500/10',
    glow: 'shadow-[0_0_20px_-4px_rgba(16,185,129,0.45)]',
    pillActive: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
  },
  Trance: {
    text: 'text-fuchsia-400',
    border: 'border-indigo-500/40',
    bgSoft: 'bg-indigo-500/10',
    glow: 'shadow-[0_0_20px_-4px_rgba(217,70,239,0.45)]',
    pillActive:
      'bg-gradient-to-r from-indigo-500/25 to-fuchsia-500/25 text-fuchsia-300 border-fuchsia-500/50',
  },
  Fusion: {
    text: 'text-sky-400',
    border: 'border-sky-500/40',
    bgSoft: 'bg-sky-500/10',
    glow: 'shadow-[0_0_20px_-4px_rgba(14,165,233,0.45)]',
    pillActive: 'bg-sky-500/20 text-sky-300 border-sky-500/50',
  },
};

const SUNO_CHAR_LIMITS: Array<200 | 500 | 1000> = [200, 500, 1000];

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  config,
  onChangeConfig,
  ollamaStatus,
  onOpenOllamaModal,
  onApplyPreset,
  onOpenHistory,
  historyCount,
  onOpenAB,
  abCount,
  onOpenChat,
}) => {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const accent = GENRE_ACCENTS[config.mainGenre];

  useEffect(() => {
    if (!presetsOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setPresetsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPresetsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [presetsOpen]);

  const isRunning = Boolean(ollamaStatus?.running);
  const isInstalled = Boolean(ollamaStatus?.installed);

  const ledClass = isRunning
    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
    : isInstalled
      ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
      : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]';

  const statusLabel = isRunning
    ? config.ollamaModel || ollamaStatus?.models?.[0]?.name || 'Ollama Ready'
    : isInstalled
      ? 'Ollama Standby'
      : 'Ollama Offline';

  return (
    <header className="studio-rack sticky top-9 z-30 rounded-2xl px-4 py-3 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Brand Badge */}
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl border ${accent.border} ${accent.bgSoft} ${accent.glow} transition-all duration-300`}
          >
            <Sliders className={`h-5 w-5 ${accent.text}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-[0.14em] text-slate-100 uppercase">
                Producer Electro
              </h1>
              <span
                className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${accent.pillActive}`}
              >
                {config.mainGenre}
              </span>
            </div>
            <p className="font-mono text-[11px] tracking-wide text-slate-400">
              SUNO &amp; UDIO PROMPT ARCHITECT
            </p>
          </div>
        </div>

        {/* Center Hardware Switches */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Platform Switch: Suno AI / Udio */}
          <div className="flex items-center gap-1.5 rounded-xl border border-[#1E2433] bg-[#08090C] p-1">
            <button
              type="button"
              onClick={() => onChangeConfig({ targetPlatform: 'suno' })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                config.targetPlatform === 'suno'
                  ? `${accent.pillActive} border`
                  : 'border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Suno AI
            </button>
            <button
              type="button"
              onClick={() => onChangeConfig({ targetPlatform: 'udio' })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                config.targetPlatform === 'udio'
                  ? `${accent.pillActive} border`
                  : 'border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Udio
            </button>

            {config.targetPlatform === 'suno' && (
              <div className="ml-1 flex items-center border-l border-[#1E2433] pl-1.5">
                {SUNO_CHAR_LIMITS.map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => onChangeConfig({ sunoMaxChars: limit })}
                    title={`Suno max ${limit} characters`}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                      config.sunoMaxChars === limit
                        ? `${accent.text} bg-white/10`
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {limit}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Generation Mode Switch: Ollama AI / Instant */}
          <div className="flex items-center gap-1 rounded-xl border border-[#1E2433] bg-[#08090C] p-1">
            <button
              type="button"
              onClick={() => onChangeConfig({ generationMode: 'ollama' })}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                config.generationMode === 'ollama'
                  ? `${accent.pillActive} border`
                  : 'border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Ollama AI
            </button>
            <button
              type="button"
              onClick={() => onChangeConfig({ generationMode: 'instant' })}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                config.generationMode === 'instant'
                  ? `${accent.pillActive} border`
                  : 'border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Instant
            </button>
          </div>

          {/* Clickable Ollama Status Pill */}
          <button
            type="button"
            onClick={onOpenOllamaModal}
            className="flex items-center gap-2 rounded-xl border border-[#1E2433] bg-[#08090C] px-3 py-1.5 text-xs text-slate-200 transition-colors hover:border-slate-600 hover:bg-[#141822]"
            title="Configure local Ollama engine & models"
          >
            <span className={`h-2 w-2 rounded-full ${ledClass}`} />
            <span className="max-w-[140px] truncate font-mono text-[11px]">
              {statusLabel}
            </span>
            <Activity className="h-3.5 w-3.5 text-slate-500" />
          </button>
        </div>

        {/* Right Actions: Pro Presets, A/B Compare, History */}
        <div className="flex items-center gap-2">
          {/* Pro Presets Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setPresetsOpen((prev) => !prev)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                presetsOpen
                  ? `${accent.pillActive}`
                  : 'border-[#1E2433] bg-[#08090C] text-slate-200 hover:border-slate-600'
              }`}
            >
              <Sparkles className={`h-3.5 w-3.5 ${accent.text}`} />
              <span>Pro Presets</span>
              <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                {PRO_PRESETS.length}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                  presetsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {presetsOpen && (
              <div className="studio-rack absolute right-0 mt-2 w-[380px] max-w-[90vw] overflow-hidden rounded-2xl shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#1E2433] bg-[#08090C]/80 px-3.5 py-2.5">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Studio Signature Presets
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {PRO_PRESETS.length} PATCHES
                  </span>
                </div>
                <div className="max-h-[420px] divide-y divide-[#1E2433]/70 overflow-y-auto">
                  {PRO_PRESETS.map((preset) => {
                    const presetAccent = GENRE_ACCENTS[preset.mainGenre];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onApplyPreset(preset);
                          setPresetsOpen(false);
                        }}
                        className="group w-full px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-100 group-hover:text-white">
                            {preset.name}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${presetAccent.pillActive}`}
                          >
                            {preset.bpm} BPM
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span className="truncate">{preset.tagline}</span>
                          <span className="shrink-0 font-mono text-[10px] text-slate-500">
                            {preset.subGenre} · {preset.key}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* AI Producer Chat */}
          <button
            type="button"
            onClick={onOpenChat}
            className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20 cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5 text-cyan-300" />
            <span>AI Chat</span>
          </button>

          {/* A/B Compare */}
          <button
            type="button"
            onClick={onOpenAB}
            className="flex items-center gap-1.5 rounded-xl border border-[#1E2433] bg-[#08090C] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-[#141822]"
          >
            <GitCompare className="h-3.5 w-3.5 text-slate-400" />
            <span>A/B</span>
            <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              {abCount}
            </span>
          </button>

          {/* History */}
          <button
            type="button"
            onClick={onOpenHistory}
            className="flex items-center gap-1.5 rounded-xl border border-[#1E2433] bg-[#08090C] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-[#141822]"
          >
            <History className="h-3.5 w-3.5 text-slate-400" />
            <span>History</span>
            <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              {historyCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
