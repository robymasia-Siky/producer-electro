import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Power, RotateCcw, Sliders, Sparkles, Volume2, Waves } from 'lucide-react';
import { DEFAULT_MIX_STATE, MIX_MODULE_META, type MixModuleMeta } from '../data/mixMastering.ts';
import { analyzeMixClashes } from '../utils/mixAdvisor.ts';
import type { MixMasteringState, ProducerConfig } from '../types/producer.ts';

interface MixMasteringRackProps {
  mix: MixMasteringState;
  onChange: (next: MixMasteringState) => void;
  config?: ProducerConfig;
}

interface StudioSectionDef {
  id: string;
  title: string;
  subtitle: string;
  keys: (keyof MixMasteringState)[];
  accent: string;
}

const STUDIO_SECTIONS: StudioSectionDef[] = [
  {
    id: 'low-end',
    title: 'Low-End & Kick',
    subtitle: 'Phase, Punch & Sub Translation',
    keys: ['sidechain', 'subMono', 'kickCharacter', 'bassTexture'],
    accent: 'text-cyan-400',
  },
  {
    id: 'spatial',
    title: 'Spatial & Depth',
    subtitle: 'Stereo Width, M/S Matrix, Reverb & Echo',
    keys: ['stereoWidth', 'midSide', 'reverbEngine', 'delayMatrix'],
    accent: 'text-indigo-400',
  },
  {
    id: 'bus-sat',
    title: 'Bus, Transients & Saturation',
    subtitle: 'Glue Compression, Attack & Harmonic Color',
    keys: ['busCompression', 'transientShaper', 'saturation'],
    accent: 'text-amber-400',
  },
  {
    id: 'mastering',
    title: 'Mastering & Era',
    subtitle: 'LUFS Target, True Peak, Tilt & Sonic Medium',
    keys: ['loudnessTarget', 'headroomCeiling', 'spectralTilt', 'mediumEra'],
    accent: 'text-emerald-400',
  },
];

export const MixMasteringRack: React.FC<MixMasteringRackProps> = ({ mix, onChange, config }) => {
  const allKeys = Object.keys(MIX_MODULE_META) as (keyof MixMasteringState)[];
  const activeCount = allKeys.filter((k) => mix[k].enabled).length;
  const allEnabled = activeCount === allKeys.length;
  const adviceList = config ? analyzeMixClashes(config) : [];

  const toggleModule = (key: keyof MixMasteringState) => {
    const current = mix[key];
    onChange({
      ...mix,
      [key]: {
        ...current,
        enabled: !current.enabled,
      },
    });
  };

  const selectValue = <K extends keyof MixMasteringState>(
    key: K,
    value: MixMasteringState[K]['value'],
  ) => {
    onChange({
      ...mix,
      [key]: {
        enabled: true,
        value,
      },
    });
  };

  const handleStudioDefaults = () => {
    onChange(structuredClone(DEFAULT_MIX_STATE));
  };

  const handleSetAll = (enabled: boolean) => {
    const next: MixMasteringState = {
      sidechain: { ...mix.sidechain, enabled },
      subMono: { ...mix.subMono, enabled },
      kickCharacter: { ...mix.kickCharacter, enabled },
      bassTexture: { ...mix.bassTexture, enabled },
      stereoWidth: { ...mix.stereoWidth, enabled },
      midSide: { ...mix.midSide, enabled },
      reverbEngine: { ...mix.reverbEngine, enabled },
      delayMatrix: { ...mix.delayMatrix, enabled },
      busCompression: { ...mix.busCompression, enabled },
      transientShaper: { ...mix.transientShaper, enabled },
      saturation: { ...mix.saturation, enabled },
      loudnessTarget: { ...mix.loudnessTarget, enabled },
      headroomCeiling: { ...mix.headroomCeiling, enabled },
      spectralTilt: { ...mix.spectralTilt, enabled },
      mediumEra: { ...mix.mediumEra, enabled },
    };
    onChange(next);
  };

  const getSectionIcon = (id: string) => {
    switch (id) {
      case 'low-end':
        return <Volume2 className="h-4 w-4 text-cyan-400" />;
      case 'spatial':
        return <Waves className="h-4 w-4 text-indigo-400" />;
      case 'bus-sat':
        return <Sliders className="h-4 w-4 text-amber-400" />;
      default:
        return <Sparkles className="h-4 w-4 text-emerald-400" />;
    }
  };

  return (
    <section className="studio-rack rounded-2xl p-5 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#1E2433] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/30">
            <Sliders className="h-4 w-4 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
                Mix &amp; Mastering Rack
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0E14] border border-[#1E2433] px-2.5 py-0.5 font-mono text-[11px] text-cyan-300">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    activeCount > 0
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : 'bg-slate-600'
                  }`}
                />
                {activeCount}/{allKeys.length} ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              15 outboard hardware &amp; mastering processors injected into your prompt DNA
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStudioDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D1017] hover:bg-[#161B26] border border-[#1E2433] hover:border-cyan-500/40 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Studio Defaults
          </button>
          <button
            type="button"
            onClick={() => handleSetAll(!allEnabled)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              allEnabled
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {allEnabled ? 'Bypass All' : 'Enable All'}
          </button>
        </div>
      </div>

      {/* Mix & Frequency Clash Advisor */}
      {adviceList.length > 0 && (
        <div className="rounded-xl border border-[#1E2433] bg-[#08090C]/90 p-3.5 space-y-2">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Mix &amp; Frequency Clash Advisor (Live)
          </div>
          <div className="grid gap-1.5">
            {adviceList.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                  item.severity === 'warning'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : item.severity === 'tip'
                      ? 'border-cyan-500/35 bg-cyan-500/10 text-cyan-200'
                      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                {item.severity === 'warning' ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
                ) : item.severity === 'tip' ? (
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
                )}
                <div>
                  <span className="font-semibold">{item.title}: </span>
                  <span className="text-slate-300">{item.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 Studio Sections */}
      <div className="space-y-6">
        {STUDIO_SECTIONS.map((section) => (
          <div key={section.id} className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                {getSectionIcon(section.id)}
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  {section.title}
                </h3>
                <span className="hidden sm:inline text-[11px] font-mono text-slate-500">
                  // {section.subtitle}
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-500">
                {section.keys.filter((k) => mix[k].enabled).length}/{section.keys.length} ON
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {section.keys.map((key) => {
                const meta = MIX_MODULE_META[key] as MixModuleMeta<string>;
                const state = mix[key];
                const isActive = state.enabled;

                return (
                  <div
                    key={key}
                    className={`rounded-xl border p-3.5 transition-all ${
                      isActive
                        ? 'bg-[#0E131D] border-cyan-500/30 shadow-[inset_0_1px_0_rgba(34,211,238,0.08)]'
                        : 'bg-[#090B10]/80 border-[#1E2433] opacity-75 hover:opacity-95'
                    }`}
                  >
                    {/* Card Top Row: LED + Label + Active/Bypass Switch */}
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full transition-all ${
                              isActive
                                ? 'bg-emerald-400 shadow-[0_0_8px_#34d399,0_0_14px_rgba(34,211,238,0.45)]'
                                : 'bg-slate-700'
                            }`}
                            title={isActive ? 'Module Active' : 'Module Bypassed'}
                          />
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {meta.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleModule(key)}
                        aria-pressed={isActive}
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                          isActive
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.18)]'
                            : 'bg-[#121620] border-[#1E2433] text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        {isActive ? 'ACTIVE' : 'BYPASS'}
                      </button>
                    </div>

                    {/* Pill Selector */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {meta.options.map((opt) => {
                        const selected = state.value === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              selectValue(key, opt as MixMasteringState[typeof key]['value'])
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer border ${
                              selected
                                ? isActive
                                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
                                  : 'bg-slate-800/80 border-slate-600/60 text-slate-300'
                                : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200 hover:border-slate-600'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
