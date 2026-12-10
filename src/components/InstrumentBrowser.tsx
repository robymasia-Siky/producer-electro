import React, { useMemo, useState } from 'react';
import {
  AudioWaveform,
  GripVertical,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  INSTRUMENT_CATEGORIES,
  WORLD_INSTRUMENTS,
} from '../data/instruments.ts';
import { buildSmartInstrumentSelection } from '../utils/producerBrain.ts';
import type {
  InstrumentCategory,
  InstrumentItem,
  InstrumentRole,
  MainGenre,
  ProducerConfig,
  SelectedInstrument,
} from '../types/producer.ts';

interface InstrumentBrowserProps {
  config: ProducerConfig;
  onChangeInstruments: (list: SelectedInstrument[]) => void;
}

const INSTRUMENT_ROLES: InstrumentRole[] = [
  'Lead',
  'Bass',
  'Pad/Atmos',
  'Arp/Pluck',
  'Rhythm/Perc',
  'FX/Texture',
  'Vocal',
];

const GENRE_ACCENTS: Record<
  MainGenre,
  {
    text: string;
    border: string;
    bgSoft: string;
    pillActive: string;
    ring: string;
  }
> = {
  House: {
    text: 'text-amber-400',
    border: 'border-amber-500/40',
    bgSoft: 'bg-amber-500/10',
    pillActive: 'bg-amber-500/20 text-amber-200 border-amber-500/50',
    ring: 'focus:border-amber-500/60',
  },
  Techno: {
    text: 'text-cyan-400',
    border: 'border-cyan-500/40',
    bgSoft: 'bg-cyan-500/10',
    pillActive: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50',
    ring: 'focus:border-cyan-500/60',
  },
  Dub: {
    text: 'text-emerald-400',
    border: 'border-emerald-500/40',
    bgSoft: 'bg-emerald-500/10',
    pillActive: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50',
    ring: 'focus:border-emerald-500/60',
  },
  Trance: {
    text: 'text-fuchsia-400',
    border: 'border-indigo-500/40',
    bgSoft: 'bg-indigo-500/10',
    pillActive:
      'bg-gradient-to-r from-indigo-500/25 to-fuchsia-500/25 text-fuchsia-200 border-fuchsia-500/50',
    ring: 'focus:border-fuchsia-500/60',
  },
  Fusion: {
    text: 'text-sky-400',
    border: 'border-sky-500/40',
    bgSoft: 'bg-sky-500/10',
    pillActive: 'bg-sky-500/20 text-sky-200 border-sky-500/50',
    ring: 'focus:border-sky-500/60',
  },
};

export const InstrumentBrowser: React.FC<InstrumentBrowserProps> = ({
  config,
  onChangeInstruments,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<
    InstrumentCategory | 'All'
  >('All');
  const [customName, setCustomName] = useState('');
  const [customRole, setCustomRole] = useState<InstrumentRole>('Lead');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [smartLoading, setSmartLoading] = useState(false);

  const accent = GENRE_ACCENTS[config.mainGenre];

  const selectedMap = useMemo(() => {
    const map = new Map<string, SelectedInstrument>();
    for (const item of config.selectedInstruments) {
      map.set(item.id, item);
    }
    return map;
  }, [config.selectedInstruments]);

  const filteredInstruments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_INSTRUMENTS.filter((inst) => {
      if (activeCategory !== 'All' && inst.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        inst.promptTag.toLowerCase().includes(q) ||
        (inst.origin && inst.origin.toLowerCase().includes(q)) ||
        inst.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, activeCategory]);

  const handleToggleInstrument = (item: InstrumentItem) => {
    if (selectedMap.has(item.id)) {
      onChangeInstruments(
        config.selectedInstruments.filter((s) => s.id !== item.id)
      );
    } else {
      const next: SelectedInstrument = {
        id: item.id,
        name: item.name,
        promptTag: item.promptTag,
        role: item.defaultRole,
      };
      onChangeInstruments([...config.selectedInstruments, next]);
    }
  };

  const handleChangeRole = (id: string, role: InstrumentRole) => {
    onChangeInstruments(
      config.selectedInstruments.map((inst) =>
        inst.id === id ? { ...inst, role } : inst
      )
    );
  };

  const handleRemove = (id: string) => {
    onChangeInstruments(
      config.selectedInstruments.filter((inst) => inst.id !== id)
    );
  };

  const handleDropReorder = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...config.selectedInstruments];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDragIndex(null);
    onChangeInstruments(next);
  };

  const handleAutoSelect = async () => {
    setSmartLoading(true);
    try {
      if (window.electronAPI?.suggestInstruments) {
        const aiList = await window.electronAPI.suggestInstruments(config);
        if (aiList && aiList.length > 0) {
          onChangeInstruments(aiList);
          return;
        }
      }
      onChangeInstruments(buildSmartInstrumentSelection(config));
    } finally {
      setSmartLoading(false);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const customItem: SelectedInstrument = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      promptTag: trimmed,
      role: customRole,
      isCustom: true,
    };
    onChangeInstruments([...config.selectedInstruments, customItem]);
    setCustomName('');
  };

  return (
    <section className="studio-rack space-y-4 rounded-2xl p-5">
      {/* Header & Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2433] pb-3.5">
        <div className="flex items-center gap-2.5">
          <AudioWaveform className={`h-5 w-5 ${accent.text}`} />
          <div>
            <h2 className="text-sm font-bold tracking-wider text-slate-100 uppercase">
              Hardware &amp; Instrument Rack
            </h2>
            <p className="font-mono text-[11px] text-slate-400">
              {WORLD_INSTRUMENTS.length} STUDIO UNITS ·{' '}
              {config.selectedInstruments.length} PATCHED
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoSelect}
            disabled={smartLoading}
            title="Seleziona strumenti intelligenti in base a genere, blend, mood, energia e tema della traccia"
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${accent.pillActive}`}
          >
            {smartLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {smartLoading ? 'AI Selecting...' : 'AI Smart Select (Genere/Mood/Tema)'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onChangeInstruments([])}
            disabled={config.selectedInstruments.length === 0}
            className="flex items-center gap-1.5 rounded-xl border border-[#1E2433] bg-[#08090C] px-3 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Active Signal Chain */}
      <div className="rounded-xl border border-[#1E2433] bg-[#08090C]/85 p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Active Signal Chain ({config.selectedInstruments.length})
          </span>
          <span className="font-mono text-[10px] text-slate-500">
            Trascina per priorità token (Suno/Udio)
          </span>
        </div>

        {config.selectedInstruments.length === 0 ? (
          <p className="py-2 text-xs text-slate-500">
            No instruments patched yet. Click any unit below or use{' '}
            <span className="text-slate-300">AI Producer Auto-Select</span>.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {config.selectedInstruments.map((inst, idx) => (
              <div
                key={inst.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(idx)}
                onDragEnd={() => setDragIndex(null)}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs cursor-grab active:cursor-grabbing transition-opacity ${
                  dragIndex === idx ? 'opacity-50' : 'opacity-100'
                } ${accent.border} ${accent.bgSoft}`}
              >
                <GripVertical className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span className="font-mono text-[10px] text-cyan-400/90">
                  #{idx + 1}
                </span>
                <span className="font-semibold text-slate-100">
                  {inst.name}
                </span>
                {inst.isCustom && (
                  <span className="rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-slate-300 uppercase">
                    Custom
                  </span>
                )}
                <select
                  value={inst.role}
                  onChange={(e) =>
                    handleChangeRole(inst.id, e.target.value as InstrumentRole)
                  }
                  className="rounded-md border border-[#263044] bg-[#08090C] px-1.5 py-0.5 font-mono text-[10px] text-slate-200 outline-none"
                >
                  {INSTRUMENT_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleRemove(inst.id)}
                  aria-label={`Remove ${inst.name}`}
                  className="rounded p-0.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search & Category Filter Tabs */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search synths, drum machines, world instruments, tags (e.g. 909, moog, dub, sitar)..."
            className={`w-full rounded-xl border border-[#1E2433] bg-[#08090C] py-2 pr-9 pl-9 text-xs text-slate-100 placeholder:text-slate-600 outline-none ${accent.ring}`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
              activeCategory === 'All'
                ? accent.pillActive
                : 'border-[#1E2433] bg-[#08090C] text-slate-400 hover:border-slate-600 hover:text-slate-200'
            }`}
          >
            All ({WORLD_INSTRUMENTS.length})
          </button>
          {INSTRUMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                activeCategory === cat
                  ? accent.pillActive
                  : 'border-[#1E2433] bg-[#08090C] text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Instrument Grid */}
      <div className="grid max-h-[300px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
        {filteredInstruments.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-[#1E2433] bg-[#08090C]/50 py-8 text-center text-xs text-slate-500">
            No instruments match &ldquo;{searchQuery}&rdquo;. Add it as a custom
            unit below.
          </div>
        ) : (
          filteredInstruments.map((item) => {
            const isSelected = selectedMap.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleToggleInstrument(item)}
                className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? `${accent.border} ${accent.bgSoft}`
                    : 'border-[#1E2433] bg-[#08090C]/75 hover:border-slate-600 hover:bg-[#141822]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      isSelected ? 'text-white' : 'text-slate-200'
                    }`}
                  >
                    {item.name}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      isSelected
                        ? `${accent.pillActive} border`
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {item.defaultRole}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-500">
                  <span className="truncate">{item.category}</span>
                  {item.origin && (
                    <span className="shrink-0 rounded bg-white/[0.04] px-1.5 py-0.5 text-slate-400">
                      {item.origin}
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Custom Instrument Adder */}
      <form
        onSubmit={handleAddCustom}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1E2433] bg-[#08090C]/80 p-3"
      >
        <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          Custom Unit:
        </span>
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="e.g. Elektron Analog Rytm, Bowed Psaltery..."
          className={`min-w-[180px] flex-1 rounded-lg border border-[#1E2433] bg-[#10131A] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 outline-none ${accent.ring}`}
        />
        <select
          value={customRole}
          onChange={(e) => setCustomRole(e.target.value as InstrumentRole)}
          className="rounded-lg border border-[#1E2433] bg-[#10131A] px-2.5 py-1.5 font-mono text-xs text-slate-200 outline-none"
        >
          {INSTRUMENT_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={!customName.trim()}
          className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${accent.pillActive}`}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </form>
    </section>
  );
};
