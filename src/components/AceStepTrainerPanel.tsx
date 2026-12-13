import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  FileAudio,
  FolderPlus,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Trash2,
  Wrench,
} from 'lucide-react';
import { formatDurationMmSs } from '../utils/producerBrain.ts';
import type {
  AceStepAdapterType,
  AceStepModelVariant,
  AceStepTrainResult,
  AceStepTrainerProgressEvent,
  AceStepTrainerStatus,
  WavTrackAnalysis,
} from '../types/acestep.ts';

interface AceStepTrainerPanelProps {
  activeOllamaModel?: string;
  defaultStyleHint?: string;
  onAdapterTrained?: (adapterName: string) => void;
}

export const AceStepTrainerPanel: React.FC<AceStepTrainerPanelProps> = ({
  activeOllamaModel,
  defaultStyleHint,
  onAdapterTrained,
}) => {
  const [trainerStatus, setTrainerStatus] = useState<AceStepTrainerStatus | null>(null);
  const [tracks, setTracks] = useState<WavTrackAnalysis[]>([]);
  const [searchFilter, setSearchFilter] = useState('');

  // Dataset & Training Parameters
  const [adapterName, setAdapterName] = useState('producer_custom_style');
  const [triggerTag, setTriggerTag] = useState('custom_signature');
  const [styleHint, setStyleHint] = useState(defaultStyleHint || 'electronic club production');
  const [adapterType, setAdapterType] = useState<AceStepAdapterType>('lora');
  const [modelVariant, setModelVariant] = useState<AceStepModelVariant>('turbo');
  const [epochs, setEpochs] = useState(200);
  const [loraRank, setLoraRank] = useState(64);
  const [learningRate, setLearningRate] = useState(0.0003);
  const [maxDurationSec, setMaxDurationSec] = useState(0);
  const [normalizeMode, setNormalizeMode] = useState<'none' | 'peak' | 'lufs'>('peak');
  const [lowVram8Gb, setLowVram8Gb] = useState(true);
  const [runAnalyzePass, setRunAnalyzePass] = useState(false);

  const [busyMode, setBusyMode] = useState<'analyze' | 'export' | 'train' | null>(null);
  const [progress, setProgress] = useState<AceStepTrainerProgressEvent | null>(null);
  const [logTail, setLogTail] = useState<string[]>([]);
  const [trainResult, setTrainResult] = useState<AceStepTrainResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshTrainerStatus = useCallback(async () => {
    if (!window.electronAPI?.getAceStepTrainerStatus) return;
    try {
      const st = await window.electronAPI.getAceStepTrainerStatus();
      setTrainerStatus(st);
    } catch {
      // ignore outside Electron
    }
  }, []);

  useEffect(() => {
    void refreshTrainerStatus();
  }, [refreshTrainerStatus]);

  useEffect(() => {
    const unsub = window.electronAPI?.onAceStepTrainerProgress?.((ev) => {
      setProgress(ev);
      if (ev.logLine) {
        setLogTail((prev) => [...prev.slice(-11), ev.logLine!]);
      }
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const totalDurationSec = useMemo(
    () => tracks.reduce((sum, t) => sum + (Number.isFinite(t.durationSec) ? t.durationSec : 0), 0),
    [tracks]
  );

  const filteredTracks = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.fileName.toLowerCase().includes(q) ||
        t.keyscale.toLowerCase().includes(q) ||
        String(t.bpm).includes(q) ||
        t.caption.toLowerCase().includes(q)
    );
  }, [searchFilter, tracks]);

  const runAnalyzePaths = async (inputPaths: string[], existing = tracks) => {
    if (!window.electronAPI?.analyzeAceStepDatasetTracks || inputPaths.length === 0) return;
    setBusyMode('analyze');
    setErrorMessage(null);
    setStatusMessage(null);
    setProgress({
      stage: 'scan',
      progress: 3,
      message: `Analisi tracce audio in corso (${inputPaths.length} sorgenti, nessun limite)...`,
    });
    try {
      const summary = await window.electronAPI.analyzeAceStepDatasetTracks({
        inputPaths,
        triggerTag,
        styleHint,
        existingTracks: existing,
      });
      setTracks(summary.tracks);
      setStatusMessage(
        `Analizzate ${summary.trackCount} tracce audio (${formatDurationMmSs(Math.round(summary.totalDurationSec))} totali) con BPM, Key, dBFS e caption pronte per il training.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Errore durante analisi tracce WAV.');
    } finally {
      setBusyMode(null);
      setProgress(null);
    }
  };

  const handleAddFiles = async () => {
    const picked = await window.electronAPI?.pickAceStepTrainingFiles?.();
    if (!picked || picked.canceled || picked.filePaths.length === 0) return;
    await runAnalyzePaths(picked.filePaths, tracks);
  };

  const handleAddFolder = async () => {
    const picked = await window.electronAPI?.pickAceStepTrainingFolder?.();
    if (!picked || picked.canceled || !picked.dirPath) return;
    await runAnalyzePaths([picked.dirPath], tracks);
  };

  const handleReanalyzeAll = async () => {
    if (tracks.length === 0) return;
    await runAnalyzePaths(
      tracks.map((t) => t.filePath),
      []
    );
  };

  const updateTrackField = <K extends keyof WavTrackAnalysis>(
    id: string,
    field: K,
    value: WavTrackAnalysis[K]
  ) => {
    setTracks((prev) =>
      prev.map((tr) => (tr.id === id ? { ...tr, [field]: value, analysisEngine: 'edited' } : tr))
    );
  };

  const handleRemoveTrack = (id: string) => {
    setTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleExportDatasetOnly = async () => {
    if (!window.electronAPI?.exportAceStepDatasetOnly || tracks.length === 0) return;
    setBusyMode('export');
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await window.electronAPI.exportAceStepDatasetOnly({
        tracks,
        datasetName: adapterName,
        triggerTag,
        styleHint,
      });
      setStatusMessage(
        `Dataset Side-Step generato con ${res.trackCount} tracce in: ${res.datasetDir} (file .txt + dataset.json pronti).`
      );
      await refreshTrainerStatus();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Esportazione dataset fallita.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleOneClickTrain = async () => {
    if (!window.electronAPI?.startAceStepTraining) {
      setErrorMessage('Trainer LoRA disponibile nell’app desktop Electron.');
      return;
    }
    if (tracks.length === 0) {
      setErrorMessage('Carica prima una o più tracce WAV o una cartella dataset.');
      return;
    }

    setBusyMode('train');
    setErrorMessage(null);
    setStatusMessage(null);
    setTrainResult(null);
    setLogTail([]);
    setProgress({
      stage: 'preparing',
      progress: 2,
      message: 'Avvio pipeline autonoma 1-Click (Dataset + Side-Step + Training LoRA GPU)...',
    });

    try {
      const res = await window.electronAPI.startAceStepTraining({
        adapterName,
        triggerTag,
        styleHint,
        adapterType,
        modelVariant,
        epochs,
        learningRate,
        loraRank,
        maxDurationSec,
        normalizeMode,
        targetLufs: -14,
        lowVram8Gb,
        runAnalyzePass,
        tracks,
        activeOllamaModel,
      });
      setTrainResult(res);
      if (res.ok) {
        setStatusMessage(res.message);
        onAdapterTrained?.(res.adapterName);
      } else {
        setErrorMessage(res.message || 'Training LoRA interrotto o fallito.');
      }
      await refreshTrainerStatus();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Errore imprevisto durante training.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleCancelTrain = async () => {
    await window.electronAPI?.cancelAceStepTraining?.();
  };

  return (
    <div className="rounded-xl bg-[#07090D] border border-fuchsia-500/35 p-4 space-y-4">
      {/* Trainer Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#1E2433] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-fuchsia-500/15 border border-fuchsia-400/40">
            <Database className="h-4 w-4 text-fuchsia-300" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              Dataset WAV Illimitato &amp; 1-Click ACE-Step LoRA Trainer
              <span className="rounded px-1.5 py-0.5 text-[10px] font-mono bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-200">
                UNLIMITED TRACKS
              </span>
            </h4>
            <p className="text-[11px] text-slate-400">
              Analizza qualsiasi numero di tracce WAV/FLAC/MP3 (BPM, Key Chroma, dBFS, Centroid), crea il dataset automatico e addestra un adapter LoRA con un solo tasto.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
          {trainerStatus?.gpuDetected && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-cyan-200">
              <Cpu className="h-3 w-3 text-cyan-400" />
              {trainerStatus.gpuDetected}
              {trainerStatus.vramTotalMb > 0 ? ` (${Math.round(trainerStatus.vramTotalMb / 1024)}GB)` : ''}
            </span>
          )}
          <span
            className={`px-2 py-1 rounded border ${
              trainerStatus?.hasVenv && trainerStatus?.hasSideStep
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
            }`}
          >
            {trainerStatus?.hasVenv && trainerStatus?.hasSideStep
              ? 'Side-Step CUDA Pronto'
              : 'Auto-Setup al 1° Training'}
          </span>
          <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-fuchsia-200">
            Adapter: {trainerStatus?.installedAdapters.length ?? 0}
          </span>
        </div>
      </div>

      {/* Unlimited File & Recursive Folder Ingestion */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyMode !== null}
            onClick={() => void handleAddFiles()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/50 text-fuchsia-100 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Carica Tracce WAV / Audio (Illimitate)
          </button>
          <button
            type="button"
            disabled={busyMode !== null}
            onClick={() => void handleAddFolder()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-100 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            Scansiona Intera Cartella (Ricorsivo)
          </button>
          {tracks.length > 0 && (
            <>
              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => void handleReanalyzeAll()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Rianalizza Tutte
              </button>
              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => setTracks([])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-200 text-xs cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Svuota ({tracks.length})
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <span>
            Tracce: <strong className="text-white">{tracks.length}</strong>
          </span>
          <span>·</span>
          <span>
            Durata tot: <strong className="text-fuchsia-300">{formatDurationMmSs(Math.round(totalDurationSec))}</strong>
          </span>
        </div>
      </div>

      {/* Model & LoRA Config Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-lg bg-[#0B0E14] border border-[#1E2433] p-3">
        <div>
          <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
            Nome Adapter / Modello LoRA
          </label>
          <input
            type="text"
            value={adapterName}
            onChange={(e) => setAdapterName(e.target.value)}
            placeholder="my_techno_sound"
            className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2.5 py-1.5 text-xs text-white font-mono"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
            Trigger Tag Unico (opz.)
          </label>
          <input
            type="text"
            value={triggerTag}
            onChange={(e) => setTriggerTag(e.target.value)}
            placeholder="my_signature_sound"
            className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2.5 py-1.5 text-xs text-white font-mono"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
            Descrizione Stile Base Dataset (arricchita con i dati reali WAV)
          </label>
          <input
            type="text"
            value={styleHint}
            onChange={(e) => setStyleHint(e.target.value)}
            placeholder="melodic techno, dark punchy club kick, analog synth bass"
            className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2.5 py-1.5 text-xs text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
            Architettura Adapter
          </label>
          <select
            value={adapterType}
            onChange={(e) => setAdapterType(e.target.value as AceStepAdapterType)}
            className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2 py-1.5 text-xs text-slate-100 font-mono"
          >
            <option value="lora">LoRA (PEFT — Consigliato)</option>
            <option value="lokr">LoKR (Kronecker compatto)</option>
            <option value="dora">DoRA</option>
            <option value="loha">LoHA</option>
            <option value="oft">OFT</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
            Variante Base ACE-Step 1.5
          </label>
          <select
            value={modelVariant}
            onChange={(e) => setModelVariant(e.target.value as AceStepModelVariant)}
            className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2 py-1.5 text-xs text-slate-100 font-mono"
          >
            <option value="turbo">Turbo (acestep-v15-turbo)</option>
            <option value="base">Base (acestep-v15-base)</option>
            <option value="sft">SFT (acestep-v15-sft)</option>
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Epoche</label>
            <input
              type="number"
              min={5}
              max={2000}
              value={epochs}
              onChange={(e) => setEpochs(Math.max(5, Number(e.target.value)))}
              className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2 py-1.5 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Rank</label>
            <input
              type="number"
              min={8}
              max={256}
              step={8}
              value={loraRank}
              onChange={(e) => setLoraRank(Math.max(8, Number(e.target.value)))}
              className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2 py-1.5 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Max s</label>
            <input
              type="number"
              min={0}
              max={600}
              value={maxDurationSec}
              onChange={(e) => setMaxDurationSec(Math.max(0, Number(e.target.value)))}
              title="0 = durata automatica intera"
              className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2 py-1.5 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">LR</label>
            <input
              type="number"
              step={0.00005}
              value={learningRate}
              onChange={(e) => setLearningRate(Math.max(1e-6, Number(e.target.value)))}
              className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2 py-1.5 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Norm.</label>
            <select
              value={normalizeMode}
              onChange={(e) => setNormalizeMode(e.target.value as 'none' | 'peak' | 'lufs')}
              className="w-full rounded-md bg-[#07090D] border border-[#1E2433] px-2 py-1.5 text-xs text-slate-100 font-mono"
            >
              <option value="peak">Peak -1 dBFS</option>
              <option value="lufs">LUFS -14</option>
              <option value="none">Originale</option>
            </select>
          </div>
        </div>
      </div>

      {/* 8GB VRAM Safe Toggles */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={lowVram8Gb}
            onChange={(e) => setLowVram8Gb(e.target.checked)}
            className="accent-fuchsia-400"
          />
          <span>
            Modalità RTX 4060 8 GB Safe (Gradient Checkpointing + Offload Encoder + AdamW8bit + Chunk 60s)
          </span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={runAnalyzePass}
            disabled={adapterType !== 'lora' && adapterType !== 'dora'}
            onChange={(e) => setRunAnalyzePass(e.target.checked)}
            className="accent-fuchsia-400"
          />
          <span className={adapterType !== 'lora' && adapterType !== 'dora' ? 'opacity-50' : ''}>
            Analisi Spettrale Fisher PP++ (opzionale LoRA/DoRA)
          </span>
        </label>
      </div>

      {/* Unlimited Analyzed Tracks Table */}
      {tracks.length > 0 && (
        <div className="rounded-lg border border-[#1E2433] bg-[#0B0E14] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[#1E2433] bg-[#0D1119]">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Activity className="h-3.5 w-3.5 text-fuchsia-400" />
              <span>Tracce Analizzate ({filteredTracks.length} / {tracks.length})</span>
            </div>
            <div className="relative">
              <Search className="h-3 w-3 text-slate-500 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filtra nome, BPM, key..."
                className="pl-7 pr-2.5 py-1 rounded bg-[#07090D] border border-[#1E2433] text-[11px] text-slate-200"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-[#1E2433]">
            {filteredTracks.map((tr) => (
              <div key={tr.id} className="p-2.5 space-y-2 hover:bg-slate-900/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileAudio className="h-3.5 w-3.5 text-fuchsia-300 shrink-0" />
                    <span className="text-xs font-semibold text-white truncate max-w-[260px]" title={tr.filePath}>
                      {tr.fileName}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                      {tr.format} {tr.bitsPerSample}b · {(tr.sampleRate / 1000).toFixed(1)}k
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-200 border border-cyan-500/25">
                      {tr.analysisEngine}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <label className="flex items-center gap-1 text-slate-400">
                      BPM
                      <input
                        type="number"
                        value={tr.bpm}
                        onChange={(e) => updateTrackField(tr.id, 'bpm', Number(e.target.value) || 0)}
                        className="w-14 rounded bg-[#07090D] border border-[#1E2433] px-1.5 py-0.5 text-emerald-300 text-center"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-slate-400">
                      Key
                      <input
                        type="text"
                        value={tr.keyscale}
                        onChange={(e) => updateTrackField(tr.id, 'keyscale', e.target.value)}
                        className="w-24 rounded bg-[#07090D] border border-[#1E2433] px-1.5 py-0.5 text-amber-200"
                      />
                    </label>
                    <span className="text-slate-400" title="Durata · RMS dBFS · Brightness">
                      {formatDurationMmSs(Math.round(tr.durationSec))} · {tr.rmsDb} dB · {tr.brightness}
                    </span>
                    <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tr.isInstrumental}
                        onChange={(e) => updateTrackField(tr.id, 'isInstrumental', e.target.checked)}
                        className="accent-fuchsia-400"
                      />
                      Strum.
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveTrack(tr.id)}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      title="Rimuovi traccia"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={tr.caption}
                  onChange={(e) => updateTrackField(tr.id, 'caption', e.target.value)}
                  className="w-full rounded bg-[#07090D] border border-[#1E2433] px-2.5 py-1 text-[11px] text-slate-300"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progress & Live Log Tail */}
      {progress && (
        <div className="rounded-lg bg-slate-900/90 border border-fuchsia-500/40 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-fuchsia-200 font-semibold truncate pr-2">{progress.message}</span>
            <span className="font-mono text-fuchsia-300 font-bold">{progress.progress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${progress.progress}%` }}
            />
          </div>
          {logTail.length > 0 && (
            <pre className="max-h-24 overflow-y-auto rounded bg-black/60 p-2 text-[10px] font-mono text-slate-400 whitespace-pre-wrap">
              {logTail.join('\n')}
            </pre>
          )}
        </div>
      )}

      {statusMessage && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/35 px-3 py-2 text-xs text-emerald-200">
          {statusMessage}
          {trainResult?.adapterPath && (
            <div className="font-mono text-[10px] text-emerald-300/80 mt-0.5">
              Path Adapter: {trainResult.adapterPath}
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-lg bg-rose-500/10 border border-rose-500/35 px-3 py-2 text-xs text-rose-200">
          {errorMessage}
        </div>
      )}

      {/* 1-Click Action Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={busyMode !== null || tracks.length === 0}
          onClick={() => void handleOneClickTrain()}
          className="flex-1 min-w-[260px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-cyan-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg hover:brightness-110 transition-all cursor-pointer disabled:opacity-45"
        >
          {busyMode === 'train' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Addestramento Autonomo in Corso ({progress?.stage || 'gpu'})...
            </>
          ) : busyMode === 'analyze' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analisi WAV in Corso...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              1-Click: Analizza + Dataset + Addestra Modello LoRA ({tracks.length} tracce)
            </>
          )}
        </button>

        {busyMode === 'train' && (
          <button
            type="button"
            onClick={() => void handleCancelTrain()}
            className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 text-xs font-bold cursor-pointer"
          >
            <Square className="h-3.5 w-3.5" />
            Annulla
          </button>
        )}

        <button
          type="button"
          disabled={busyMode !== null || tracks.length === 0}
          onClick={() => void handleExportDatasetOnly()}
          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer disabled:opacity-45"
          title="Salva subito dataset.json e sidecar .txt nella cartella datasets senza avviare ancora il training"
        >
          <Wrench className="h-3.5 w-3.5 text-cyan-400" />
          Esporta Solo Dataset
        </button>

        <button
          type="button"
          onClick={() => void window.electronAPI?.openAceStepTrainerDir?.('adapters')}
          className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs cursor-pointer"
        >
          <Play className="h-3 w-3 text-fuchsia-400" />
          Cartella Adapter
        </button>
      </div>
    </div>
  );
};
