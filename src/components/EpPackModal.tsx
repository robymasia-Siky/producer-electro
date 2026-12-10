import React, { useState } from 'react';
import { Check, Copy, Disc3, Download, X } from 'lucide-react';
import type { EpReleasePack, GeneratedPromptResult } from '../types/producer.ts';

interface EpPackModalProps {
  isOpen: boolean;
  pack: EpReleasePack | null;
  onClose: () => void;
}

export const EpPackModal: React.FC<EpPackModalProps> = ({ isOpen, pack, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen || !pack) return null;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportAllMd = async () => {
    const sections = [pack.clubMix, pack.dubInstrumental, pack.radioEdit]
      .map(
        (v) =>
          `## ${v.trackTitle}\n\n**Style Prompt:**\n\`\`\`\n${v.stylePrompt}\n\`\`\`\n\n**Arrangement & Metatags:**\n\`\`\`\n${v.arrangementAndLyrics}\n\`\`\`\n\n**Exclude:**\n\`${v.excludePrompt}\`\n`
      )
      .join('\n---\n\n');

    const md = `# ${pack.trackTitle} — EP Release Pack\n\n${
      pack.clubMix.coverArtPrompt
        ? `**Cover Art Prompt:**\n> ${pack.clubMix.coverArtPrompt}\n\n---\n\n`
        : ''
    }${sections}`;

    const slug = pack.trackTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const filename = `${slug}-ep-pack.md`;
    if (window.electronAPI?.exportFile) {
      await window.electronAPI.exportFile({
        defaultName: filename,
        content: md,
        filters: [{ name: 'Markdown', extensions: ['md'] }],
      });
      return;
    }
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const versions: Array<{ key: string; badge: string; data: GeneratedPromptResult }> = [
    { key: 'club', badge: 'A1 · Club Mix', data: pack.clubMix },
    { key: 'dub', badge: 'B1 · Dub / Instrumental', data: pack.dubInstrumental },
    { key: 'radio', badge: 'A2 · Radio Edit', data: pack.radioEdit },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="studio-rack w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1E2433] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
              <Disc3 className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                Release / EP Pack — {pack.trackTitle}
              </h2>
              <p className="font-mono text-[11px] text-slate-400">
                3 versioni coerenti pronte per Suno v6 / Udio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportAllMd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 px-3 py-1.5 font-mono text-xs text-cyan-200 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export EP (.md)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1E2433] bg-[#08090C] p-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {versions.map(({ key, badge, data }) => (
            <div
              key={key}
              className="rounded-xl bg-[#08090C] border border-[#1E2433] p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                    {badge}
                  </span>
                </div>
                <p className="text-xs font-bold text-white">{data.trackTitle}</p>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase text-slate-400">
                      Style Prompt
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(data.stylePrompt, `${key}-style`)}
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      {copiedKey === `${key}-style` ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="rounded-lg bg-[#0D1017] border border-[#1E2433] p-2.5 text-[11px] text-slate-200 leading-relaxed max-h-36 overflow-y-auto">
                    {data.stylePrompt}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase text-slate-400">
                      Arrangement &amp; Metatags
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(data.arrangementAndLyrics, `${key}-arr`)}
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      {copiedKey === `${key}-arr` ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="rounded-lg bg-[#0D1017] border border-[#1E2433] p-2.5 font-mono text-[10px] text-slate-300 whitespace-pre-wrap max-h-44 overflow-y-auto">
                    {data.arrangementAndLyrics}
                  </pre>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
