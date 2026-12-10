import React, { useMemo, useState } from 'react';
import {
  Clock,
  FolderOpen,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { HistoryEntry } from '../types/producer.ts';

interface HistoryDrawerProps {
  isOpen: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onLoadEntry: (entry: HistoryEntry) => void;
  onToggleStar: (id: string) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll?: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  entries,
  onClose,
  onLoadEntry,
  onToggleStar,
  onDeleteEntry,
  onClearAll,
}) => {
  const [query, setQuery] = useState('');
  const [starredOnly, setStarredOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (starredOnly && !item.starred) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.config.subGenre.toLowerCase().includes(q) ||
        item.config.mainGenre.toLowerCase().includes(q) ||
        item.result.stylePrompt.toLowerCase().includes(q)
      );
    });
  }, [entries, query, starredOnly]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#08090C] border-l border-[#1E2433] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E2433] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/30">
              <Clock className="h-4 w-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-100">
                Session History
              </h2>
              <p className="font-mono text-[10px] text-slate-400">
                {entries.length} SAVED SNAPSHOTS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#10131A] border border-[#1E2433] p-1.5 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            aria-label="Close history drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="border-b border-[#1E2433] px-5 py-3 space-y-2.5 bg-[#0B0E14]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search genre, title, or prompt..."
              className="w-full rounded-lg bg-[#08090C] border border-[#1E2433] focus:border-cyan-400/60 focus:outline-none pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStarredOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                starredOnly
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  : 'bg-[#08090C] border-[#1E2433] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Star className={`h-3 w-3 ${starredOnly ? 'fill-amber-400' : ''}`} />
              Starred Only
            </button>

            {onClearAll && entries.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="font-mono text-[10px] text-rose-400/80 hover:text-rose-300 transition-colors cursor-pointer"
              >
                CLEAR ALL
              </button>
            )}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#1E2433] p-8 text-center space-y-1.5">
              <p className="text-xs font-medium text-slate-300">No matching sessions</p>
              <p className="text-[11px] text-slate-500">
                Generated prompts are automatically archived here.
              </p>
            </div>
          ) : (
            filtered.map((entry) => (
              <div
                key={entry.id}
                className="studio-rack rounded-xl p-3.5 space-y-2.5 transition-colors hover:border-cyan-500/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-semibold text-slate-100 truncate">
                        {entry.title}
                      </h3>
                      <span className="shrink-0 rounded bg-cyan-500/10 border border-cyan-500/30 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                        {entry.quality.overallScore}/100
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-400">
                      <span>{entry.config.subGenre}</span>
                      <span>·</span>
                      <span>{entry.config.bpm} BPM</span>
                      <span>·</span>
                      <span>{entry.result.targetPlatform.toUpperCase()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStar(entry.id)}
                      className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                        entry.starred
                          ? 'text-amber-400 bg-amber-500/10'
                          : 'text-slate-500 hover:text-amber-300'
                      }`}
                      title={entry.starred ? 'Unstar' : 'Star'}
                    >
                      <Star className={`h-3.5 w-3.5 ${entry.starred ? 'fill-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      className="rounded-md p-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                      title="Delete entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="font-mono text-[11px] text-slate-300 line-clamp-2 bg-[#08090C] border border-[#1E2433] rounded-lg p-2">
                  {entry.result.stylePrompt}
                </p>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="font-mono text-[10px] text-slate-500">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>

                  <button
                    type="button"
                    onClick={() => onLoadEntry(entry)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition-colors cursor-pointer"
                  >
                    <FolderOpen className="h-3 w-3" />
                    Load into Studio
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
