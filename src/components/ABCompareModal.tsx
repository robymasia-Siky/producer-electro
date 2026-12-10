import React, { useState } from 'react';
import { Check, Copy, GitCompare, Trash2, X } from 'lucide-react';
import type { ABSlotItem, ABSlotsTuple } from '../utils/storage.ts';

interface ABCompareModalProps {
  isOpen: boolean;
  slots: ABSlotsTuple;
  onClose: () => void;
  onClearSlot: (index: 0 | 1) => void;
  onClearAll: () => void;
}

export const ABCompareModal: React.FC<ABCompareModalProps> = ({
  isOpen,
  slots,
  onClose,
  onClearSlot,
  onClearAll,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const renderSlot = (slot: ABSlotItem | null, index: 0 | 1) => {
    const slotLetter = index === 0 ? 'A' : 'B';
    const accentBadge =
      index === 0
        ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
        : 'bg-indigo-500/15 border-indigo-400/40 text-indigo-300';

    if (!slot) {
      return (
        <div className="rounded-xl bg-[#08090C] border border-dashed border-[#1E2433] p-8 flex flex-col items-center justify-center text-center min-h-[360px]">
          <span
            className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold mb-3 ${accentBadge}`}
          >
            DECK {slotLetter}
          </span>
          <p className="text-xs font-medium text-slate-300">Empty Comparison Slot</p>
          <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
            Click <span className="font-mono text-indigo-300">Save to A/B</span> in the Output
            Console to load a prompt variation into Deck {slotLetter}.
          </p>
        </div>
      );
    }

    const { result, label } = slot;

    return (
      <div className="studio-rack rounded-xl p-4 space-y-4 flex flex-col">
        {/* Slot Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[#1E2433] pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${accentBadge}`}
              >
                DECK {slotLetter}
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {result.targetPlatform.toUpperCase()} · {result.engineUsed.toUpperCase()}
              </span>
            </div>
            <h3 className="text-xs font-semibold text-slate-100 mt-1.5 truncate">{label}</h3>
          </div>

          <button
            type="button"
            onClick={() => onClearSlot(index)}
            className="rounded-lg bg-[#08090C] border border-[#1E2433] p-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
            title={`Clear Deck ${slotLetter}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Style Prompt */}
        <div className="rounded-lg bg-[#08090C] border border-[#1E2433] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
              Style Prompt ({result.stylePrompt.length} chars)
            </span>
            <button
              type="button"
              onClick={() => handleCopy(result.stylePrompt, `${slotLetter}-style`)}
              className="inline-flex items-center gap-1 rounded bg-[#121620] border border-[#1E2433] px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:text-cyan-300 cursor-pointer"
            >
              {copiedKey === `${slotLetter}-style` ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  COPIED
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  COPY
                </>
              )}
            </button>
          </div>
          <p className="font-mono text-xs text-slate-100 leading-relaxed whitespace-pre-wrap">
            {result.stylePrompt}
          </p>
        </div>

        {/* Arrangement & Lyrics */}
        <div className="rounded-lg bg-[#08090C] border border-[#1E2433] p-3 space-y-2 flex-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-indigo-300">
              Arrangement &amp; Lyrics
            </span>
            <button
              type="button"
              onClick={() => handleCopy(result.arrangementAndLyrics, `${slotLetter}-arr`)}
              className="inline-flex items-center gap-1 rounded bg-[#121620] border border-[#1E2433] px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:text-indigo-300 cursor-pointer"
            >
              {copiedKey === `${slotLetter}-arr` ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  COPIED
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  COPY
                </>
              )}
            </button>
          </div>
          <pre className="font-mono text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
            {result.arrangementAndLyrics}
          </pre>
        </div>

        {/* Exclude Prompt */}
        <div className="rounded-lg bg-[#08090C] border border-[#1E2433] p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-rose-300">
              Exclude / Negative
            </span>
            <button
              type="button"
              onClick={() => handleCopy(result.excludePrompt, `${slotLetter}-excl`)}
              disabled={!result.excludePrompt}
              className="inline-flex items-center gap-1 rounded bg-[#121620] border border-[#1E2433] px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:text-rose-300 disabled:opacity-40 cursor-pointer"
            >
              {copiedKey === `${slotLetter}-excl` ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  COPIED
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  COPY
                </>
              )}
            </button>
          </div>
          <p className="font-mono text-[11px] text-slate-400 whitespace-pre-wrap">
            {result.excludePrompt || 'None'}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div className="relative z-10 w-full max-w-6xl max-h-[90vh] flex flex-col rounded-2xl bg-[#08090C] border border-[#1E2433] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E2433] px-5 py-4 bg-[#0B0E14]">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/30">
              <GitCompare className="h-4 w-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-100">
                A/B Prompt Comparator
              </h2>
              <p className="font-mono text-[10px] text-slate-400">
                Side-by-side studio deck inspection
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(slots[0] || slots[1]) && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#10131A] hover:bg-rose-500/10 border border-[#1E2433] hover:border-rose-500/30 px-3 py-1.5 font-mono text-[11px] text-slate-300 hover:text-rose-300 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Both
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#10131A] border border-[#1E2433] p-1.5 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
              aria-label="Close A/B comparator"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Two-column comparison grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {renderSlot(slots[0], 0)}
          {renderSlot(slots[1], 1)}
        </div>
      </div>
    </div>
  );
};
