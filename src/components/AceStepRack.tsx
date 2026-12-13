import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AudioWaveform,
  CheckCircle2,
  Cpu,
  Download,
  FileAudio,
  FolderOpen,
  Layers,
  Loader2,
  Music,
  Play,
  RefreshCw,
  Scissors,
  Sparkles,
  Square,
  Wand2,
  Wrench,
} from 'lucide-react';
import { formatDurationMmSs, getEffectiveDurationSec } from '../utils/producerBrain.ts';
import type { GeneratedPromptResult, ProducerConfig } from '../types/producer.ts';
import type {
  AceStepGenerateResult,
  AceStepLegoTrack,
  AceStepProgressEvent,
  AceStepStatus,
  AceStepTaskType,
} from '../types/acestep.ts';

interface AceStepRackProps {
  config: ProducerConfig;
  result: GeneratedPromptResult | null;
}

const TASK_MODES: {
  id: AceStepTaskType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'text2music',
    label: 'Text2Music',
    desc: 'Genera brano WAV da prompt e metatag attuali',
    icon: Music,
  },
  {
    id: 'cover',
    label: 'Cover / Style',
    desc: 'Trasforma un brano esistente in un nuovo stile',
    icon: Sparkles,
  },
  {
    id: 'repaint',
    label: 'Repaint',
    desc: 'Rigenera solo una sezione (es. da 30s a 60s)',
    icon: Scissors,
  },
  {
    id: 'lego',
    label: 'Lego Stem',
    desc: 'Aggiungi o isola una traccia strumento su base audio',
    icon: Layers,
  },
];

const LEGO_TRACKS: AceStepLegoTrack[] = [
  'drums',
  'bass',
  'synth',
  'vocals',
  'guitar',
  'keyboard',
  'percussion',
  'strings',
  'fx',
];

export const AceStepRack: React.FC<AceStepRackProps> = ({ config, result }) => {
  const [status, setStatus] = useState<AceStepStatus | null>(null);
  const [taskType, setTaskType] = useState<AceStepTaskType>('text2music');
  const [srcAudioPath, setSrcAudioPath] = useState('');
  const [audioCoverStrength, setAudioCoverStrength] = useState(0.75);
  const [coverNoiseStrength, setCoverNoiseStrength] = useState(0.2);
  const [repaintStart, setRepaintStart] = useState(30);
  const [repaintEnd, setRepaintEnd] = useState(60);
  const [legoTrack, setLegoTrack] = useState<AceStepLegoTrack>('synth');
  const [durationSec, setDurationSec] = useState(() =>
    Math.min(240, getEffectiveDurationSec(config))
  );
  const [useLm, setUseLm] = useState(false);
  const [busyAction, setBusyAction] = useState<'generate' | 'download' | 'setup' | 'server' | null>(null);
  const [progress, setProgress] = useState<AceStepProgressEvent | null>(null);
  const [lastOutput, setLastOutput] = useState<AceStepGenerateResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    if (!window.electronAPI?.getAceStepStatus) return;
    try {
      const st = await window.electronAPI.getAceStepStatus();
      setStatus(st);
    } catch {
      // ignore outside desktop
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    const unsub = window.electronAPI?.onAceStepProgress?.((ev) => {
      setProgress(ev);
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const audioUrl = useMemo(() => {
    if (!lastOutput?.ok || !lastOutput.audioBase64) return null;
    try {
      const bin = atob(lastOutput.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/wav' });
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  }, [lastOutput]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleToggleServer = async () => {
    if (!window.electronAPI) return;
    setBusyAction('server');
    setErrorMsg(null);
    try {
      const st = status?.running
        ? await window.electronAPI.stopAceStep()
        : await window.electronAPI.startAceStep();
      setStatus(st);
      if (st.backendError) setErrorMsg(st.backendError);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSetupEngine = async () => {
    if (!window.electronAPI?.setupAceStepEngine) return;
    setBusyAction('setup');
    setErrorMsg(null);
    setProgress({ scope: 'setup', pct: 5, message: 'Avvio installazione acestep.cpp...' });
    try {
      const res = await window.electronAPI.setupAceStepEngine();
      if (!res.ok) setErrorMsg(res.error || 'Setup ace-server non riuscito.');
      await refreshStatus();
    } finally {
      setBusyAction(null);
      setProgress(null);
    }
  };

  const handleDownloadModels = async (bundle: 'core' | 'lego-base' | 'lm') => {
    if (!window.electronAPI?.downloadAceStepModels) return;
    setBusyAction('download');
    setErrorMsg(null);
    setProgress({ scope: 'download', pct: 2, message: `Preparo download bundle ${bundle}...` });
    try {
      const res = await window.electronAPI.downloadAceStepModels(bundle);
      if (!res.ok) setErrorMsg(res.error || 'Download modelli non riuscito.');
      await refreshStatus();
    } finally {
      setBusyAction(null);
      setProgress(null);
    }
  };

  const handlePickSrcAudio = async () => {
    if (!window.electronAPI?.pickAceStepAudio) return;
    const res = await window.electronAPI.pickAceStepAudio();
    if (!res.canceled && res.filePath) {
      setSrcAudioPath(res.filePath);
    }
  };

  const handlePickOutputDir = async () => {
    if (!window.electronAPI?.pickAceStepOutputDir) return;
    const res = await window.electronAPI.pickAceStepOutputDir();
    if (!res.canceled) {
      await refreshStatus();
    }
  };

  const handleGenerate = async () => {
    if (!window.electronAPI?.generateAceStepAudio) {
      setErrorMsg('ACE-Step Locale richiede l’app desktop Electron.');
      return;
    }
    setBusyAction('generate');
    setErrorMsg(null);
    setProgress({ scope: 'generate', pct: 5, message: 'Inizializzazione generazione WAV locale...' });
    try {
      const res = await window.electronAPI.generateAceStepAudio({
        taskType,
        caption: result?.stylePrompt || `${config.subGenre}, ${config.bpm} BPM, ${config.moods.join(', ')}`,
        lyrics: config.vocalMode === 'instrumental' ? '' : result?.arrangementAndLyrics || '',
        trackTitle: result?.trackTitle || `${config.subGenre} Session`,
        bpm: config.bpm,
        keyscale: config.key,
        durationSec,
        vocalLanguage: config.primaryLanguage,
        useLm,
        srcAudioPath: taskType === 'text2music' ? undefined : srcAudioPath,
        audioCoverStrength,
        coverNoiseStrength,
        repaintingStart: repaintStart,
        repaintingEnd: repaintEnd,
        legoTrack,
        outputDir: status?.outputDir,
        activeOllamaModel: config.ollamaModel,
      });
      setLastOutput(res);
      if (!res.ok) {
        setErrorMsg(res.error || 'Generazione fallita.');
      }
      await refreshStatus();
    } finally {
      setBusyAction(null);
      setProgress(null);
    }
  };

  const handleCancel = async () => {
    await window.electronAPI?.cancelAceStepJob?.();
  };

  const hasCore = Boolean(status?.models.hasSynthCore);
  const hasBase = Boolean(status?.models.hasBaseModel);
  const hasLm = Boolean(status && status.models.lm.length > 0);

  return (
    <section className="studio-rack rounded-2xl p-5 space-y-5 border border-emerald-500/25">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#1E2433] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/40">
            <AudioWaveform className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-wide text-slate-100 uppercase">
              ACE-Step.cpp — Generatore Audio Locale (GGML C++)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Sintesi 48kHz offline in background (text2music, cover, repaint, lego) su RTX 4060 / CPU → file WAV
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] border ${
              status?.running
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                : status?.binaryFound
                  ? 'bg-cyan-500/10 border-cyan-400/30 text-cyan-300'
                  : 'bg-amber-500/10 border-amber-400/30 text-amber-300'
            }`}
          >
            <Cpu className="h-3 w-3" />
            {status?.running
              ? `Server Online :${status.port}`
              : status?.binaryFound
                ? 'Binario Pronto (Spento)'
                : 'Binario Da Installare'}
          </span>

          <button
            type="button"
            onClick={() => void refreshStatus()}
            className="p-1.5 rounded-lg bg-[#08090C] border border-[#1E2433] text-slate-400 hover:text-white cursor-pointer"
            title="Aggiorna stato ACE-Step"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Engine & Model Setup Panel */}
      <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
            <span
              className={`px-2 py-0.5 rounded border ${
                status?.binaryFound
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              ace-server: {status?.binaryFound ? 'OK' : 'Assente'}
            </span>
            <span
              className={`px-2 py-0.5 rounded border ${
                hasCore
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              Core GGUF (Turbo+VAE+Emb): {hasCore ? 'OK' : 'Mancante'}
            </span>
            <span
              className={`px-2 py-0.5 rounded border ${
                hasBase
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              Base (Lego): {hasBase ? 'OK' : 'Opzionale'}
            </span>
            <span
              className={`px-2 py-0.5 rounded border ${
                hasLm
                  ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              LM 5Hz: {hasLm ? 'OK' : 'Opzionale'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!status?.binaryFound && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleSetupEngine()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Wrench className="h-3.5 w-3.5" />
                Installa Binario C++ (ace-server)
              </button>
            )}

            {status?.binaryFound && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleToggleServer()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                  status.running
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                    : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
                }`}
              >
                {status.running ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {status.running ? 'Ferma Server' : 'Avvia Server Background'}
              </button>
            )}

            {!hasCore && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleDownloadModels('core')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Scarica Modelli Core (3.5 GB)
              </button>
            )}

            {!hasBase && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleDownloadModels('lego-base')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                + Base per Lego (1.6 GB)
              </button>
            )}

            {!hasLm && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleDownloadModels('lm')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                + LM 1.7B (1.9 GB)
              </button>
            )}
          </div>
        </div>

        {/* Output folder row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E2433] text-xs">
          <div className="flex items-center gap-2 text-slate-400 truncate max-w-full">
            <FolderOpen className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
            <span className="font-mono text-[11px] truncate">
              Cartella WAV Output: {status?.outputDir || 'Documents/Producer Electro/ACE-Step Output'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePickOutputDir()}
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] cursor-pointer"
            >
              Cambia Cartella
            </button>
            <button
              type="button"
              onClick={() => void window.electronAPI?.openAceStepOutputDir?.()}
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-[11px] cursor-pointer"
            >
              Apri Cartella
            </button>
          </div>
        </div>
      </div>

      {/* Task Type Selector */}
      <div className="space-y-2">
        <label className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
          Modalità Generazione ACE-Step
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {TASK_MODES.map((m) => {
            const Icon = m.icon;
            const active = taskType === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setTaskType(m.id)}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100 shadow-[0_0_16px_-4px_rgba(16,185,129,0.4)]'
                    : 'bg-[#08090C] border-[#1E2433] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <Icon className={`h-4 w-4 ${active ? 'text-emerald-300' : 'text-slate-400'}`} />
                  {m.label}
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{m.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Audio-to-Audio Parameters */}
      {taskType !== 'text2music' && (
        <div className="rounded-xl bg-[#08090C] border border-cyan-500/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-200 truncate">
              <FileAudio className="h-4 w-4 text-cyan-400 shrink-0" />
              <span className="font-mono text-[11px] truncate">
                {srcAudioPath || 'Nessun file audio sorgente selezionato (WAV / MP3)'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handlePickSrcAudio()}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold cursor-pointer"
            >
              Scegli Audio Sorgente
            </button>
          </div>

          {taskType === 'cover' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Cover Strength (Fedeltà struttura)</span>
                  <span className="font-mono text-cyan-300">{audioCoverStrength.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={audioCoverStrength}
                  onChange={(e) => setAudioCoverStrength(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Cover Noise Strength (Timbro originale)</span>
                  <span className="font-mono text-cyan-300">{coverNoiseStrength.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.8}
                  step={0.05}
                  value={coverNoiseStrength}
                  onChange={(e) => setCoverNoiseStrength(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>
          )}

          {taskType === 'repaint' && (
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Inizio Repaint (sec)</label>
                <input
                  type="number"
                  min={0}
                  value={repaintStart}
                  onChange={(e) => setRepaintStart(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg bg-[#0B0E14] border border-[#1E2433] px-3 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Fine Repaint (sec)</label>
                <input
                  type="number"
                  min={1}
                  value={repaintEnd}
                  onChange={(e) => setRepaintEnd(Math.max(repaintStart + 1, Number(e.target.value)))}
                  className="w-full rounded-lg bg-[#0B0E14] border border-[#1E2433] px-3 py-1.5 text-xs text-slate-100"
                />
              </div>
            </div>
          )}

          {taskType === 'lego' && (
            <div className="space-y-1.5 pt-1">
              <label className="block text-xs text-slate-300">
                Traccia / Stem da generare o isolare (`base` model):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {LEGO_TRACKS.map((trk) => (
                  <button
                    key={trk}
                    type="button"
                    onClick={() => setLegoTrack(trk)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono border cursor-pointer ${
                      legoTrack === trk
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-[#0B0E14] border-[#1E2433] text-slate-400 hover:text-white'
                    }`}
                  >
                    {trk}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Duration & Synth Controls */}
      <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div>
          <div className="flex justify-between text-xs text-slate-300 mb-1">
            <span>Durata Audio</span>
            <span className="font-mono text-emerald-300">{formatDurationMmSs(durationSec)} ({durationSec}s)</span>
          </div>
          <input
            type="range"
            min={15}
            max={240}
            step={5}
            value={durationSec}
            onChange={(e) => setDurationSec(Number(e.target.value))}
            className="w-full accent-emerald-400"
          />
        </div>

        <div className="text-xs text-slate-400 font-mono space-y-0.5">
          <div>BPM: <span className="text-slate-200">{config.bpm}</span> · Key: <span className="text-slate-200">{config.key}</span></div>
          <div className="truncate">Prompt: <span className="text-cyan-300">{result?.trackTitle || config.subGenre}</span></div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={useLm}
            disabled={!hasLm}
            onChange={(e) => setUseLm(e.target.checked)}
            className="accent-emerald-400"
          />
          <span className={!hasLm ? 'opacity-50' : ''}>Usa 5Hz LM CoT {hasLm ? '' : '(Non installato)'}</span>
        </label>
      </div>

      {/* Progress & Errors */}
      {progress && (
        <div className="rounded-xl bg-slate-900/90 border border-emerald-500/35 p-3 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-emerald-200 font-medium">{progress.message}</span>
            <span className="font-mono text-emerald-300 font-bold">{progress.pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${progress.pct}%` }}
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-4 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Primary Generate Button */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => void handleGenerate()}
          className="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
        >
          {busyAction === 'generate' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sintesi Locale in Corso...
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              Genera File WAV Locale ({taskType})
            </>
          )}
        </button>

        {busyAction === 'generate' && (
          <button
            type="button"
            onClick={() => void handleCancel()}
            className="px-4 py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-xs font-bold cursor-pointer"
          >
            Annulla
          </button>
        )}
      </div>

      {/* Audio Output Player */}
      {lastOutput?.ok && audioUrl && (
        <div className="rounded-xl bg-[#08090C] border border-emerald-500/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              <span>WAV salvato: {lastOutput.fileName}</span>
              {lastOutput.elapsedMs && (
                <span className="font-mono text-[11px] text-slate-400">
                  ({(lastOutput.elapsedMs / 1000).toFixed(1)}s)
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (lastOutput.filePath) {
                    setSrcAudioPath(lastOutput.filePath);
                    setTaskType('cover');
                  }
                }}
                className="px-2.5 py-1 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-[11px] cursor-pointer"
              >
                Usa come Sorgente (Cover/Lego)
              </button>
              <button
                type="button"
                onClick={() => void window.electronAPI?.openAceStepOutputDir?.(lastOutput.filePath)}
                className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] cursor-pointer"
              >
                Mostra WAV nella Cartella
              </button>
            </div>
          </div>
          <audio controls src={audioUrl} className="w-full h-10" />
        </div>
      )}
    </section>
  );
};
