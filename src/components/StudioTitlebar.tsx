import React, { useState } from 'react';
import { Disc3, Minus, Square, X, Zap } from 'lucide-react';

interface StudioTitlebarProps {
  bpm: number;
  tapFlash: boolean;
}

export const StudioTitlebar: React.FC<StudioTitlebarProps> = ({ bpm, tapFlash }) => {
  const [maximized, setMaximized] = useState(false);

  const handleMin = () => window.electronAPI?.windowMinimize?.();
  const handleMax = async () => {
    if (window.electronAPI?.windowMaximize) {
      const next = await window.electronAPI.windowMaximize();
      setMaximized(next);
    }
  };
  const handleClose = () => window.electronAPI?.windowClose?.();

  return (
    <div className="sticky top-0 z-50 h-9 w-full bg-[#06070A] border-b border-[#1A2030] px-3 flex items-center justify-between select-none daw-drag">
      {/* Left Brand & Telemetry */}
      <div className="flex items-center gap-2.5">
        <div className="h-5 w-5 rounded-md bg-gradient-to-br from-cyan-500/25 to-indigo-500/25 border border-cyan-500/40 flex items-center justify-center">
          <Disc3 className="h-3 w-3 text-cyan-400" />
        </div>
        <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-slate-200 uppercase">
          Producer Electro
        </span>
        <span className="hidden sm:inline-block font-mono text-[10px] text-slate-500">
          // DAW PROMPT ARCHITECT
        </span>
      </div>

      {/* Center Shortcut Hints + Tap Tempo LED */}
      <div className="hidden md:flex items-center gap-3 font-mono text-[10px] text-slate-500">
        <span className="flex items-center gap-1">
          <kbd className="rounded bg-[#121622] border border-[#22293B] px-1.5 py-0.5 text-slate-300">
            Ctrl+G
          </kbd>
          <span>Genera</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="rounded bg-[#121622] border border-[#22293B] px-1.5 py-0.5 text-slate-300">
            Ctrl+1..4
          </kbd>
          <span>Rack</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="rounded bg-[#121622] border border-[#22293B] px-1.5 py-0.5 text-slate-300">
            Space
          </kbd>
          <span
            className={`transition-colors ${
              tapFlash ? 'text-cyan-300 font-semibold' : ''
            }`}
          >
            Tap ({bpm} BPM)
          </span>
          {tapFlash && <Zap className="h-3 w-3 text-cyan-400 animate-pulse" />}
        </span>
      </div>

      {/* Right Window Controls */}
      <div className="flex items-center gap-1 daw-no-drag">
        <button
          type="button"
          onClick={handleMin}
          aria-label="Riduci a icona"
          className="h-6 w-7 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#161B26] transition-colors cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleMax}
          aria-label={maximized ? 'Ripristina' : 'Ingrandisci'}
          className="h-6 w-7 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#161B26] transition-colors cursor-pointer"
        >
          <Square className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Chiudi"
          className="h-6 w-7 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-rose-600/80 transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
