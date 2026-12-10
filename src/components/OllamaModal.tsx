import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  Loader2,
  Play,
  RefreshCw,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import type { OllamaStatus } from '../types/producer.ts';

interface OllamaModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: OllamaStatus | null;
  selectedModel: string;
  onSelectModel: (m: string) => void;
  onRefreshStatus: () => Promise<void>;
  onStartOllama: () => Promise<void>;
  onPullModel: (m: string) => Promise<{ ok: boolean; error?: string }>;
  onCreateProModel: () => Promise<{ ok: boolean; modelName?: string; error?: string }>;
  learnedCount: number;
}

const RECOMMENDED_MODELS: Array<{
  name: string;
  tag: string;
  vram: string;
  description: string;
}> = [
  {
    name: 'llama3.1:8b',
    tag: 'Balanced',
    vram: '~5.0 GB',
    description: 'Fast, reliable instruction following for studio prompts.',
  },
  {
    name: 'qwen2.5:14b',
    tag: 'Pro Quality',
    vram: '~9.0 GB',
    description: 'High-precision sound design & arrangement detail.',
  },
  {
    name: 'qwen2.5:7b',
    tag: 'Compact',
    vram: '~4.7 GB',
    description: 'Crisp structured output with low memory footprint.',
  },
  {
    name: 'mistral:7b',
    tag: 'Creative',
    vram: '~4.1 GB',
    description: 'Punchy phrasing and strong creative genre blending.',
  },
  {
    name: 'gemma2:9b',
    tag: 'Nuanced',
    vram: '~5.5 GB',
    description: 'Rich atmospheric & lyrical nuance for vocal tracks.',
  },
];

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${Math.round(mb)} MB`;
}

export const OllamaModal: React.FC<OllamaModalProps> = ({
  isOpen,
  onClose,
  status,
  selectedModel,
  onSelectModel,
  onRefreshStatus,
  onStartOllama,
  onPullModel,
  onCreateProModel,
  learnedCount,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [starting, setStarting] = useState(false);
  const [pullingModel, setPullingModel] = useState<string | null>(null);
  const [creatingPro, setCreatingPro] = useState(false);
  const [proStatus, setProStatus] = useState<string | null>(null);
  const [pullError, setPullError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isRunning = Boolean(status?.running);
  const isInstalled = Boolean(status?.installed);
  const installedModels = status?.models ?? [];
  const installedNames = new Set(installedModels.map((m) => m.name));

  const handleRefresh = async () => {
    setRefreshing(true);
    setPullError(null);
    try {
      await onRefreshStatus();
    } finally {
      setRefreshing(false);
    }
  };

  const handleStart = async () => {
    setStarting(true);
    setPullError(null);
    try {
      await onStartOllama();
    } finally {
      setStarting(false);
    }
  };

  const handlePull = async (modelName: string) => {
    setPullingModel(modelName);
    setPullError(null);
    try {
      const res = await onPullModel(modelName);
      if (!res.ok) {
        setPullError(res.error || `Impossibile scaricare ${modelName}.`);
      } else {
        onSelectModel(modelName);
      }
    } finally {
      setPullingModel(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090C]/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="studio-rack relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#263044] bg-[#10131A]/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E2433] bg-[#08090C]/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10">
              <Cpu className="h-4 w-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-wider text-slate-100 uppercase">
                Local Ollama AI Engine
              </h2>
              <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-slate-400">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isRunning
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                      : isInstalled
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                />
                <span>
                  {isRunning
                    ? 'Connected'
                    : isInstalled
                      ? 'Installed (Stopped)'
                      : 'Not Detected'}
                </span>
                {status?.endpoint && (
                  <span className="text-slate-600">· {status.endpoint}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-1.5 rounded-lg border border-[#1E2433] bg-[#08090C] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>Aggiorna</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg border border-[#1E2433] bg-[#08090C] p-1.5 text-slate-400 transition-colors hover:border-slate-600 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="space-y-5 overflow-y-auto p-5">
          {/* Connection / Start Banner */}
          {!isRunning && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="flex items-start gap-3">
                <Server className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="text-xs font-semibold text-amber-200">
                    {isInstalled
                      ? 'Ollama è installato ma il servizio locale non è attivo.'
                      : 'Ollama non sembra in esecuzione su questo sistema.'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-amber-300/80">
                    {status?.error ||
                      'Avvia il daemon Ollama per generare prompt AI offline con i tuoi modelli locali.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStart}
                disabled={starting}
                className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/30 disabled:opacity-50"
              >
                {starting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Avvia Ollama</span>
              </button>
            </div>
          )}

          {pullError && (
            <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{pullError}</span>
            </div>
          )}

          {/* Dedicated producer-pro Builder (RTX 4060) */}
          <section className="rounded-xl border border-fuchsia-500/35 bg-gradient-to-r from-fuchsia-500/10 via-indigo-500/10 to-cyan-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 max-w-md">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-fuchsia-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Motore Dedicato: producer-pro
                </span>
                <span className="rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 px-2 py-0.5 font-mono text-[10px] text-fuchsia-200">
                  RTX 4060
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Crea o aggiorna in 1 click il Modelfile locale unendo{' '}
                <span className="font-mono text-cyan-300">producer-ai</span> con i tuoi{' '}
                <span className="font-mono text-fuchsia-300">{learnedCount} Gold Examples</span>{' '}
                e il database Suno v6 / Udio.
              </p>
              {proStatus && (
                <p className="font-mono text-[11px] text-emerald-300">{proStatus}</p>
              )}
            </div>

            <button
              type="button"
              disabled={creatingPro || !isRunning}
              onClick={async () => {
                setCreatingPro(true);
                setPullError(null);
                setProStatus(null);
                try {
                  const res = await onCreateProModel();
                  if (res.ok) {
                    setProStatus(`Attivo: ${res.modelName || 'producer-pro:latest'}`);
                  } else {
                    setPullError(res.error || 'Errore creazione producer-pro');
                  }
                } finally {
                  setCreatingPro(false);
                }
              }}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(217,70,239,0.3)] hover:brightness-110 disabled:opacity-50 cursor-pointer transition-all"
            >
              {creatingPro ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{creatingPro ? 'Creazione...' : 'Crea / Aggiorna producer-pro'}</span>
            </button>
          </section>

          {/* Installed Models */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Modelli Installati ({installedModels.length})
              </h3>
              <span className="font-mono text-[11px] text-slate-500">
                Attivo: {selectedModel || 'Nessuno'}
              </span>
            </div>

            {installedModels.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#1E2433] bg-[#08090C]/60 px-4 py-6 text-center text-xs text-slate-500">
                Nessun modello locale trovato. Scarica uno dei modelli
                consigliati qui sotto.
              </div>
            ) : (
              <div className="grid gap-2">
                {installedModels.map((model) => {
                  const isSelected = selectedModel === model.name;
                  return (
                    <label
                      key={model.name}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-all ${
                        isSelected
                          ? 'border-cyan-500/50 bg-cyan-500/10'
                          : 'border-[#1E2433] bg-[#08090C]/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="ollama-model"
                          checked={isSelected}
                          onChange={() => onSelectModel(model.name)}
                          className="h-4 w-4 accent-cyan-400"
                        />
                        <div>
                          <div className="font-mono text-xs font-semibold text-slate-100">
                            {model.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-400">
                            <span>{formatBytes(model.size)}</span>
                            {model.parameterSize && (
                              <span className="rounded bg-white/5 px-1.5 py-0.5 text-slate-300">
                                {model.parameterSize}
                              </span>
                            )}
                            {model.quantization && (
                              <span className="rounded bg-white/5 px-1.5 py-0.5 text-cyan-300/90">
                                {model.quantization}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                          ACTIVE
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recommended Models */}
          <section>
            <h3 className="mb-2.5 font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Modelli Consigliati
            </h3>
            <div className="grid gap-2">
              {RECOMMENDED_MODELS.map((rec) => {
                const alreadyInstalled = installedNames.has(rec.name);
                const isPulling = pullingModel === rec.name;
                return (
                  <div
                    key={rec.name}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2433] bg-[#08090C]/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-100">
                          {rec.name}
                        </span>
                        <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                          {rec.tag}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          VRAM {rec.vram}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {rec.description}
                      </p>
                    </div>

                    {alreadyInstalled ? (
                      <button
                        type="button"
                        onClick={() => onSelectModel(rec.name)}
                        className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {selectedModel === rec.name
                            ? 'Selezionato'
                            : 'Installato'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePull(rec.name)}
                        disabled={!isRunning || pullingModel !== null}
                        className="flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {isPulling ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{isPulling ? 'Scaricamento...' : 'Scarica'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
