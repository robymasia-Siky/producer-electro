import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AudioLines,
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
  PlusSquare,
  RefreshCw,
  Save,
  Scissors,
  Sliders,
  Sparkles,
  Square,
  Wand2,
  Wrench,
} from 'lucide-react';
import { formatDurationMmSs, getEffectiveDurationSec } from '../utils/producerBrain.ts';
import { prepareAceStepPromptInputs } from '../utils/aceStepPromptBridge.ts';
import type { GeneratedPromptResult, ProducerConfig } from '../types/producer.ts';
import type {
  AceFlashStatus,
  AceMusicEngineChoice,
  AceStepGenerateResult,
  AceStepLegoTrack,
  AceStepProgressEvent,
  AceStepSolver,
  AceStepStatus,
  AceStepTaskType,
} from '../types/acestep.ts';
import { AceStepTrainerPanel } from './AceStepTrainerPanel.tsx';

interface AceStepRackProps {
  config: ProducerConfig;
  result: GeneratedPromptResult | null;
  onWavGenerated?: (info: { filePath: string; trackTitle: string }) => void;
  onRequestGeneratePrompt?: () => void;
  isGeneratingPrompt?: boolean;
  justReloadedAfterSetup?: boolean;
}

const TASK_MODES: {
  id: AceStepTaskType;
  label: string;
  desc: string;
  needsBase?: boolean;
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
    label: 'Cover / Remix',
    desc: 'Trasforma un brano esistente in un nuovo stile',
    icon: Sparkles,
  },
  {
    id: 'repaint',
    label: 'Repaint',
    desc: 'Rigenera solo una sezione temporale (es. 30s-60s)',
    icon: Scissors,
  },
  {
    id: 'lego',
    label: 'Lego Stem',
    desc: 'Aggiungi uno strumento (Base model) su una base audio',
    needsBase: true,
    icon: Layers,
  },
  {
    id: 'extract',
    label: 'Extract Stem',
    desc: 'Estrai voce, batteria o basso da un brano (Base model)',
    needsBase: true,
    icon: Sliders,
  },
  {
    id: 'complete',
    label: 'Complete / Extend',
    desc: 'Continua ed estendi un brano esistente (Base model)',
    needsBase: true,
    icon: PlusSquare,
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

const SOLVERS: AceStepSolver[] = ['euler', 'dpm3m', 'sde', 'stork4'];

export const AceStepRack: React.FC<AceStepRackProps> = ({
  config,
  result,
  onWavGenerated,
  onRequestGeneratePrompt,
  isGeneratingPrompt = false,
  justReloadedAfterSetup = false,
}) => {
  const [status, setStatus] = useState<AceStepStatus | null>(null);
  const [activeEngine, setActiveEngine] = useState<AceMusicEngineChoice>('acestep-1.5');
  const [flashStatus, setFlashStatus] = useState<AceFlashStatus | null>(null);
  const [generateAbcScore, setGenerateAbcScore] = useState(false);
  const [taskType, setTaskType] = useState<AceStepTaskType>('text2music');
  const [srcAudioPath, setSrcAudioPath] = useState('');
  const [refAudioPath, setRefAudioPath] = useState('');
  const [coverNoFsq, setCoverNoFsq] = useState(false);
  const [audioCoverStrength, setAudioCoverStrength] = useState(0.75);
  const [coverNoiseStrength, setCoverNoiseStrength] = useState(0.2);
  const [repaintStart, setRepaintStart] = useState(30);
  const [repaintEnd, setRepaintEnd] = useState(60);
  const [legoTrack, setLegoTrack] = useState<AceStepLegoTrack>('synth');
  const [durationSec, setDurationSec] = useState(() =>
    Math.min(240, getEffectiveDurationSec(config))
  );
  const [solver, setSolver] = useState<AceStepSolver>('euler');
  const [inferenceSteps, setInferenceSteps] = useState<number>(0);
  const [useLm, setUseLm] = useState(false);
  const [selectedAdapter, setSelectedAdapter] = useState('');
  const [adapterScale, setAdapterScale] = useState(1.0);
  const [injectArrangementInCaption, setInjectArrangementInCaption] = useState(true);
  const [preserveCaption, setPreserveCaption] = useState(true);
  const [manualOverride, setManualOverride] = useState(false);
  const [manualCaption, setManualCaption] = useState('');
  const [manualLyrics, setManualLyrics] = useState('');

  const preparedPrompt = useMemo(
    () =>
      prepareAceStepPromptInputs({
        stylePrompt: result?.stylePrompt,
        arrangementAndLyrics: result?.arrangementAndLyrics,
        isInstrumental: config.vocalMode === 'instrumental',
        fallbackCaption: `${config.subGenre}, ${config.bpm} BPM${config.moods.length ? `, ${config.moods.join(', ')}` : ''}`,
        injectArrangementIntoCaption: injectArrangementInCaption,
      }),
    [config.bpm, config.moods, config.subGenre, config.vocalMode, injectArrangementInCaption, result]
  );

  useEffect(() => {
    setManualOverride(false);
  }, [result]);

  const activeCaption = manualOverride ? manualCaption : preparedPrompt.caption;
  const activeLyrics = manualOverride ? manualLyrics : preparedPrompt.lyrics;

  // Ableton transfer controls
  const [autoTransferAbleton, setAutoTransferAbleton] = useState(false);
  const [includeCompanionMidi, setIncludeCompanionMidi] = useState(true);
  const [includeNativeMixChain, setIncludeNativeMixChain] = useState(true);
  const [abletonMsg, setAbletonMsg] = useState<string | null>(null);
  const [needsScriptUpdate, setNeedsScriptUpdate] = useState(false);

  const [busyAction, setBusyAction] = useState<
    'generate' | 'download' | 'setup' | 'install-all' | 'server' | 'ableton' | null
  >(null);
  const [progress, setProgress] = useState<AceStepProgressEvent | null>(null);
  const [setupCompletionMsg, setSetupCompletionMsg] = useState<string | null>(() =>
    justReloadedAfterSetup
      ? 'Tutti i file ACE-Step sono scaricati, installati e ricaricati. Puoi iniziare a creare in locale!'
      : null
  );
  const [isReloadingStudio, setIsReloadingStudio] = useState(false);
  const [lastOutput, setLastOutput] = useState<AceStepGenerateResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const triggerStudioReload = useCallback(async (bannerText: string) => {
    setSetupCompletionMsg(bannerText);
    setIsReloadingStudio(true);
    try {
      window.localStorage.setItem(
        'pe_post_reload_state',
        JSON.stringify({ tab: 'acestep', setupDoneAt: Date.now() })
      );
    } catch {
      // ignore storage failure
    }
    await new Promise((r) => setTimeout(r, 1400));
    if (window.electronAPI?.reloadApp) {
      await window.electronAPI.reloadApp();
    } else {
      window.location.reload();
    }
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      if (window.electronAPI?.getAceStepStatus) {
        const st = await window.electronAPI.getAceStepStatus();
        setStatus(st);
      }
      if (window.electronAPI?.getAceFlashStatus) {
        const fst = await window.electronAPI.getAceFlashStatus();
        setFlashStatus(fst);
      }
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

  const handleInstallAll = async () => {
    if (!window.electronAPI?.installAllAceStep) return;
    setBusyAction('install-all');
    setErrorMsg(null);
    setSetupCompletionMsg(null);
    setProgress({
      scope: 'setup',
      pct: 2,
      stepLabel: 'Preparazione Setup Completo',
      message: 'Avvio installazione completa (ace-server C++ + Modelli Core GGUF)...',
    });
    try {
      const res = await window.electronAPI.installAllAceStep(false);
      const latest = await window.electronAPI.getAceStepStatus();
      setStatus(latest);
      if (!res.ok) {
        setErrorMsg(res.error || 'Installazione completa ACE-Step non riuscita.');
        setProgress(null);
      } else {
        setProgress({
          scope: 'setup',
          pct: 100,
          completed: true,
          stepLabel: 'Tutto Pronto',
          message: '✔ Tutti i file necessari per ACE-Step sono stati scaricati e installati!',
        });
        await triggerStudioReload(
          'Tutti i file ACE-Step scaricati e installati con successo! Ricarico l’app per iniziare subito a creare...'
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSetupEngine = async () => {
    if (!window.electronAPI?.setupAceStepEngine) return;
    setBusyAction('setup');
    setErrorMsg(null);
    setSetupCompletionMsg(null);
    setProgress({
      scope: 'setup',
      pct: 5,
      stepLabel: 'Setup Binario C++',
      message: 'Avvio installazione acestep.cpp...',
    });
    try {
      const res = await window.electronAPI.setupAceStepEngine();
      const latest = await window.electronAPI.getAceStepStatus();
      setStatus(latest);
      if (!res.ok) {
        setErrorMsg(res.error || 'Setup ace-server non riuscito.');
        setProgress(null);
      } else {
        setProgress({
          scope: 'setup',
          pct: 100,
          completed: true,
          stepLabel: 'Binario Installato',
          message: '✔ Binario ace-server.exe compilato e installato!',
        });
        if (latest.binaryFound && latest.models.hasSynthCore) {
          if (!latest.running) await window.electronAPI.startAceStep();
          await triggerStudioReload(
            'Binario ace-server e Modelli Core pronti! Ricarico l’ambiente per iniziare a creare...'
          );
        } else {
          setSetupCompletionMsg(
            'Binario ace-server.exe installato! Ora scarica i Modelli Core (3.5 GB) per completare il setup.'
          );
        }
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadModels = async (bundle: 'core' | 'lego-base' | 'lm') => {
    if (!window.electronAPI?.downloadAceStepModels) return;
    setBusyAction('download');
    setErrorMsg(null);
    setSetupCompletionMsg(null);
    setProgress({
      scope: 'download',
      pct: 2,
      stepLabel: `Download Bundle ${bundle.toUpperCase()}`,
      message: `Preparo download modelli ${bundle}...`,
    });
    try {
      const res = await window.electronAPI.downloadAceStepModels(bundle);
      const latest = await window.electronAPI.getAceStepStatus();
      setStatus(latest);
      if (!res.ok) {
        setErrorMsg(res.error || 'Download modelli non riuscito.');
        setProgress(null);
      } else {
        setProgress({
          scope: 'download',
          pct: 100,
          completed: true,
          stepLabel: 'Download Completato',
          message: `✔ Modelli "${bundle}" scaricati e verificati su disco!`,
        });
        if (latest.binaryFound && latest.models.hasSynthCore) {
          if (latest.running) {
            await window.electronAPI.stopAceStep();
          }
          await window.electronAPI.startAceStep();
          await triggerStudioReload(
            `Download e installazione "${bundle}" completati! Ricarico studio per attivare subito i modelli...`
          );
        } else {
          setSetupCompletionMsg(
            `Modelli "${bundle}" scaricati! Ora clicca "Installa Binario C++" per avviare la sintesi locale.`
          );
        }
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handlePickSrcAudio = async () => {
    if (!window.electronAPI?.pickAceStepAudio) return;
    const res = await window.electronAPI.pickAceStepAudio();
    if (!res.canceled && res.filePath) {
      setSrcAudioPath(res.filePath);
    }
  };

  const handlePickRefAudio = async () => {
    if (!window.electronAPI?.pickAceStepAudio) return;
    const res = await window.electronAPI.pickAceStepAudio();
    if (!res.canceled && res.filePath) {
      setRefAudioPath(res.filePath);
    }
  };

  const handlePickOutputDir = async () => {
    if (!window.electronAPI?.pickAceStepOutputDir) return;
    const res = await window.electronAPI.pickAceStepOutputDir();
    if (!res.canceled) {
      await refreshStatus();
    }
  };

  const handleTransferToAbleton = useCallback(
    async (filePath: string, trackTitle: string) => {
      if (!window.electronAPI?.importAceStepWavToAbleton) return;
      setBusyAction('ableton');
      setAbletonMsg(null);
      setNeedsScriptUpdate(false);
      setErrorMsg(null);
      try {
        const res = await window.electronAPI.importAceStepWavToAbleton({
          filePath,
          trackTitle,
          config,
          includeCompanionMidi,
          includeNativeMixChain,
        });
        if (!res.ok) {
          setErrorMsg(res.error || 'Trasferimento ad Ableton non riuscito.');
          setNeedsScriptUpdate(Boolean(res.needsScriptUpdate));
        } else {
          setAbletonMsg(
            `Trasferito in Ableton Live! ${res.tracksCreated} tracce create · Clip WAV caricata · ${res.devicesLoaded} strumenti/effetti DAW nativi caricati.`
          );
        }
      } finally {
        setBusyAction(null);
      }
    },
    [config, includeCompanionMidi, includeNativeMixChain]
  );

  const handleGenerate = async () => {
    if (!window.electronAPI?.generateAceStepAudio) {
      setErrorMsg('ACE-Step Locale richiede l’app desktop Electron.');
      return;
    }
    setBusyAction('generate');
    setErrorMsg(null);
    setAbletonMsg(null);
    setProgress({ scope: 'generate', pct: 5, message: 'Inizializzazione generazione WAV locale...' });
    try {
      const trackTitle = result?.trackTitle || `${config.subGenre} Session`;
      const isInst = config.vocalMode === 'instrumental' && activeLyrics.trim() === '[Instrumental]';

      const res =
        activeEngine === 'ace-flash'
          ? await window.electronAPI.generateAceFlashAudio({
              caption: activeCaption,
              lyrics: activeLyrics,
              trackTitle,
              bpm: config.bpm,
              keyscale: config.key,
              durationSec,
              vocalLanguage: config.primaryLanguage,
              isInstrumental: isInst,
              preserveCaption,
              generateAbcScore,
              outputDir: status?.outputDir,
              activeOllamaModel: config.ollamaModel,
            })
          : await window.electronAPI.generateAceStepAudio({
              taskType,
              caption: activeCaption,
              lyrics: activeLyrics,
              trackTitle,
              bpm: config.bpm,
              keyscale: config.key,
              durationSec,
              vocalLanguage: config.primaryLanguage,
              useLm,
              solver,
              inferenceSteps: inferenceSteps > 0 ? inferenceSteps : undefined,
              coverNoFsq,
              srcAudioPath: taskType === 'text2music' ? undefined : srcAudioPath,
              refAudioPath: refAudioPath || undefined,
              audioCoverStrength,
              coverNoiseStrength,
              repaintingStart: repaintStart,
              repaintingEnd: repaintEnd,
              legoTrack,
              outputDir: status?.outputDir,
              activeOllamaModel: config.ollamaModel,
              adapter: selectedAdapter || undefined,
              adapterScale: selectedAdapter ? adapterScale : undefined,
              preserveCaption,
              isInstrumental: isInst,
            });
      setLastOutput(res);
      if (!res.ok) {
        setErrorMsg(res.error || 'Generazione fallita.');
      } else if (res.filePath) {
        onWavGenerated?.({ filePath: res.filePath, trackTitle });
        if (autoTransferAbleton) {
          await handleTransferToAbleton(res.filePath, trackTitle);
        }
      }
      await refreshStatus();
    } finally {
      setBusyAction(null);
      setProgress(null);
    }
  };

  const handleSaveWavAs = async () => {
    if (!lastOutput?.filePath || !window.electronAPI?.saveAceStepWavAs) return;
    const res = await window.electronAPI.saveAceStepWavAs(lastOutput.filePath);
    if (res.saved && res.filePath) {
      setAbletonMsg(`Copia WAV esportata in: ${res.filePath}`);
    }
  };

  const handleCancel = async () => {
    if (activeEngine === 'ace-flash') {
      await window.electronAPI?.cancelAceFlashJob?.();
    } else {
      await window.electronAPI?.cancelAceStepJob?.();
    }
  };

  const handleInstallFlash = async () => {
    if (!window.electronAPI?.installAceFlash) return;
    setBusyAction('setup');
    setErrorMsg(null);
    setSetupCompletionMsg(null);
    setProgress({
      scope: 'setup',
      pct: 5,
      stepLabel: 'Installer Flash',
      message: 'Installazione ACE Music V1 Flash in corso...',
    });
    try {
      const res = await window.electronAPI.installAceFlash();
      await refreshStatus();
      if (!res.ok) {
        setErrorMsg(res.error || 'Installazione ACE Music V1 Flash non riuscita.');
        setProgress(null);
      } else {
        setSetupCompletionMsg('ACE Music V1 Flash installato! Avvia il servizio per iniziare a creare.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleFlashServer = async () => {
    if (!window.electronAPI) return;
    setBusyAction('server');
    setErrorMsg(null);
    try {
      const fst = flashStatus?.running
        ? await window.electronAPI.stopAceFlash()
        : await window.electronAPI.startAceFlash();
      setFlashStatus(fst);
      if (fst.backendError) setErrorMsg(fst.backendError);
    } finally {
      setBusyAction(null);
      setProgress(null);
    }
  };

  const hasCore = Boolean(status?.models.hasSynthCore);
  const hasBase = Boolean(status?.models.hasBaseModel);
  const hasLm = Boolean(status && status.models.lm.length > 0);
  const installedAdapters = status?.models.adapters || [];
  const selectedModeMeta = TASK_MODES.find((m) => m.id === taskType);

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
              {activeEngine === 'ace-flash'
                ? 'ACE Music V1 Flash — Generatore 48kHz Streaming (2B Looped)'
                : 'ACE-Step 1.5 — Generatore Audio Locale (GGML C++)'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeEngine === 'ace-flash'
                ? 'Massima qualità vocale & aderenza prompt da Producer-AI Pro + partitura ABC → WAV + Ableton Live DAW'
                : 'Tutte le modalità: Text2Music, Cover/Remix, Repaint, Lego, Extract & Complete + LoRA Custom → WAV + Ableton Live DAW'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] border ${
              (activeEngine === 'ace-flash' ? flashStatus?.running : status?.running)
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                : (activeEngine === 'ace-flash' ? flashStatus?.binaryFound : status?.binaryFound)
                  ? 'bg-cyan-500/10 border-cyan-400/30 text-cyan-300'
                  : 'bg-amber-500/10 border-amber-400/30 text-amber-300'
            }`}
          >
            <Cpu className="h-3 w-3" />
            {activeEngine === 'ace-flash'
              ? flashStatus?.running
                ? `Flash ${flashStatus.readiness} :${flashStatus.port}`
                : flashStatus?.binaryFound
                  ? 'Flash Pronto (Spento)'
                  : 'Flash Da Installare'
              : status?.running
                ? `Server Online :${status.port}`
                : status?.binaryFound
                  ? 'Binario Pronto (Spento)'
                  : 'Binario Da Installare'}
          </span>

          <button
            type="button"
            onClick={() => void refreshStatus()}
            className="p-1.5 rounded-lg bg-[#08090C] border border-[#1E2433] text-slate-400 hover:text-white cursor-pointer"
            title="Aggiorna stato motori audio"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Dual Engine Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setActiveEngine('acestep-1.5')}
          className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
            activeEngine === 'acestep-1.5'
              ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100'
              : 'bg-[#08090C] border-[#1E2433] text-slate-300 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span>ACE-Step 1.5 (acestep.cpp)</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-emerald-500/30 text-emerald-300">
              STEMS &amp; LoRA
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Text2Music, Cover, Repaint, Lego/Extract Stem, Complete + i tuoi modelli LoRA addestrati.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveEngine('ace-flash')}
          className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
            activeEngine === 'ace-flash'
              ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
              : 'bg-[#08090C] border-[#1E2433] text-slate-300 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span>ACE Music V1 Flash (2B Looped)</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/30 text-amber-300">
              NUOVO · VOCAL #1
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Brani completi 48kHz stereo fino a 10 min, streaming rapido e partitura ABC opzionale (RTX 4060 ready).
          </p>
        </button>
      </div>

      {/* Flash Engine Panel (when ACE Music V1 Flash is active) */}
      {activeEngine === 'ace-flash' && (
        <div className="rounded-xl bg-[#08090C] border border-amber-500/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                  flashStatus?.binaryFound
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                {flashStatus?.binaryFound && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
                acemusic: {flashStatus?.binaryFound ? 'Installato' : 'Assente'}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                  flashStatus?.readiness === 'ready'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                Servizio :23765: {flashStatus?.readiness ?? 'offline'}
              </span>
              {flashStatus?.audioDevice && (
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-200">
                  {flashStatus.lmBackend || 'lm'} / {flashStatus.audioDevice}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!flashStatus?.binaryFound && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleInstallFlash()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {busyAction === 'setup' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Installa ACE Music V1 Flash (1-Click)
                </button>
              )}

              {flashStatus?.binaryFound && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleToggleFlashServer()}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                    flashStatus.running
                      ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                      : 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                  }`}
                >
                  {flashStatus.running ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {flashStatus.running ? 'Ferma Flash' : 'Avvia Flash (:23765)'}
                </button>
              )}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={generateAbcScore}
              onChange={(e) => setGenerateAbcScore(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Genera prima la partitura musicale in notazione ABC (melodia &amp; accordi coerenti)</span>
          </label>

          {progress && progress.scope === 'setup' && (
            <div className="rounded-lg border border-amber-500/40 bg-slate-900/90 p-3 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-amber-200 font-medium truncate pr-2">{progress.message}</span>
                <span className="font-mono text-amber-300 font-bold">{progress.pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-300"
                  style={{ width: `${progress.pct}%` }}
                />
              </div>
            </div>
          )}

          {setupCompletionMsg && (
            <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/50 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{setupCompletionMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* Engine & Model Setup Panel (ACE-Step 1.5) */}
      {activeEngine === 'acestep-1.5' && (
      <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                status?.binaryFound
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {status?.binaryFound && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
              ace-server: {status?.binaryFound ? 'Installato' : 'Assente'}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                hasCore
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {hasCore && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
              Core GGUF (Turbo+VAE+Emb): {hasCore ? 'Scaricato' : 'Mancante'}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                hasBase
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-semibold'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              {hasBase && <CheckCircle2 className="h-3 w-3 text-cyan-400" />}
              Base (Lego/Extract/Complete): {hasBase ? 'Scaricato' : 'Opzionale'}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                hasLm
                  ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300 font-semibold'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              {hasLm && <CheckCircle2 className="h-3 w-3 text-indigo-400" />}
              LM 5Hz: {hasLm ? 'Scaricato' : 'Opzionale'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(!status?.binaryFound || !hasCore) && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleInstallAll()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-slate-950 text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
              >
                {busyAction === 'install-all' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Installa Tutto ACE-Step (Binario + Core)
              </button>
            )}

            {!status?.binaryFound && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleSetupEngine()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Wrench className="h-3.5 w-3.5" />
                Solo Binario C++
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
                Solo Modelli Core (3.5 GB)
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
                + Base per Lego/Extract/Complete (1.6 GB)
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

        {/* Inline Setup & Download Progress Bar + Completion Checkmark */}
        {progress && (progress.scope === 'setup' || progress.scope === 'download') && (
          <div
            className={`rounded-lg border p-3 space-y-2 ${
              progress.completed
                ? 'bg-emerald-500/10 border-emerald-500/50'
                : 'bg-slate-900/90 border-cyan-500/40'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {progress.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <Loader2 className="h-4 w-4 text-cyan-400 animate-spin shrink-0" />
                )}
                {progress.stepLabel && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-200 shrink-0">
                    {progress.stepLabel}
                  </span>
                )}
                <span className="text-slate-100 font-medium truncate">{progress.message}</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs shrink-0">
                {typeof progress.totalMb === 'number' && progress.totalMb > 0 && (
                  <span className="text-slate-400">
                    {progress.downloadedMb ?? 0} / {progress.totalMb} MB
                  </span>
                )}
                <span className={progress.completed ? 'text-emerald-300 font-bold' : 'text-cyan-300 font-bold'}>
                  {progress.pct}%
                </span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  progress.completed
                    ? 'bg-emerald-400'
                    : 'bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400'
                }`}
                style={{ width: `${progress.pct}%` }}
              />
            </div>

            {busyAction === 'install-all' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] font-mono">
                <div
                  className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
                    progress.pct >= 45
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-950/60 border-slate-800 text-amber-200'
                  }`}
                >
                  {progress.pct >= 45 ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                  )}
                  1. Compilazione ace-server
                </div>
                <div
                  className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
                    progress.pct >= 92
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : progress.pct >= 45
                      ? 'bg-cyan-500/10 border-cyan-500/35 text-cyan-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  {progress.pct >= 92 ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : progress.pct >= 45 ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                  ) : (
                    <span className="h-3.5 w-3.5 text-center">•</span>
                  )}
                  2. Download Modelli Core
                </div>
                <div
                  className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
                    progress.pct === 100
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : progress.pct >= 92
                      ? 'bg-cyan-500/10 border-cyan-500/35 text-cyan-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  {progress.pct === 100 ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : progress.pct >= 92 ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                  ) : (
                    <span className="h-3.5 w-3.5 text-center">•</span>
                  )}
                  3. Avvio Server &amp; Reload
                </div>
              </div>
            )}
          </div>
        )}

        {setupCompletionMsg && (
          <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{setupCompletionMsg}</span>
            </div>
            {status?.binaryFound && hasCore && !isReloadingStudio && (
              <button
                type="button"
                onClick={() =>
                  void triggerStudioReload(
                    'Reload manuale studio per applicare tutti i file ACE-Step...'
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500 text-slate-950 font-bold text-[11px] hover:brightness-110 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Ricarica &amp; Inizia
              </button>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg bg-rose-500/15 border border-rose-500/45 px-3.5 py-2 text-xs text-rose-200 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Output Destination Folder Picker (Persisted) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E2433] text-xs">
          <div className="flex items-center gap-2 text-slate-300 truncate max-w-full">
            <FolderOpen className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
            <span className="font-mono text-[11px] truncate">
              Destinazione Download WAV: {status?.outputDir || 'Documents/Producer Electro/ACE-Step Output'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePickOutputDir()}
              className="px-2.5 py-1 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold cursor-pointer"
            >
              Scegli Destinazione WAV
            </button>
            <button
              type="button"
              onClick={() => void window.electronAPI?.openAceStepOutputDir?.()}
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] cursor-pointer"
            >
              Apri Cartella
            </button>
          </div>
        </div>
      </div>
      )}

      {/* All 6 ACE-Step Task Buttons (ACE-Step 1.5 only) */}
      {activeEngine === 'acestep-1.5' && (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Tutte le Modalità ACE-Step (Text2Music + Audio-to-Audio + Stem)
          </label>
          {selectedModeMeta?.needsBase && !hasBase && (
            <span className="text-[11px] text-amber-300 font-mono">
              Richiede Base GGUF (clicca + Base in alto)
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                <div className="flex items-center justify-between gap-1 font-bold text-xs">
                  <span className="flex items-center gap-1.5">
                    <Icon className={`h-4 w-4 ${active ? 'text-emerald-300' : 'text-slate-400'}`} />
                    {m.label}
                  </span>
                  {m.needsBase && (
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-cyan-500/20">
                      BASE
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{m.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Audio-to-Audio Source + Optional Timbre Reference (ACE-Step 1.5 only) */}
      {activeEngine === 'acestep-1.5' && (
      <div className="rounded-xl bg-[#08090C] border border-cyan-500/25 p-4 space-y-3">
        {taskType !== 'text2music' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2433]">
            <div className="flex items-center gap-2 text-xs text-slate-200 truncate">
              <FileAudio className="h-4 w-4 text-cyan-400 shrink-0" />
              <span className="font-mono text-[11px] truncate">
                Sorgente ({taskType}): {srcAudioPath || 'Seleziona un file audio WAV / MP3'}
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
        )}

        {/* Optional Timbre Reference Audio */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-400 truncate">
            <FileAudio className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span className="font-mono text-[11px] truncate">
              Reference Timbrica (opz.): {refAudioPath || 'Nessuna (usa solo prompt)'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {refAudioPath && (
              <button
                type="button"
                onClick={() => setRefAudioPath('')}
                className="px-2 py-1 rounded bg-slate-900 text-slate-400 hover:text-white text-[11px] cursor-pointer"
              >
                Rimuovi
              </button>
            )}
            <button
              type="button"
              onClick={() => void handlePickRefAudio()}
              className="px-2.5 py-1 rounded-md bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-indigo-200 text-[11px] cursor-pointer"
            >
              Scegli Ref Audio
            </button>
          </div>
        </div>

        {taskType === 'cover' && (
          <div className="space-y-3 pt-2 border-t border-[#1E2433]">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={coverNoFsq}
                onChange={(e) => setCoverNoFsq(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>Modalità <code>cover-nofsq</code> (riarrangiamento stilistico più libero senza quantizzazione FSQ)</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          </div>
        )}

        {taskType === 'repaint' && (
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#1E2433]">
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

        {(taskType === 'lego' || taskType === 'extract') && (
          <div className="space-y-1.5 pt-2 border-t border-[#1E2433]">
            <label className="block text-xs text-slate-300">
              {taskType === 'lego'
                ? 'Traccia / Stem da aggiungere sopra la base:'
                : 'Traccia / Stem da estrarre dall’audio:'}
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

      {/* Producer-AI Pro -> ACE-Step Live Prompt & Metatags Bridge */}
      <div className="rounded-xl bg-[#08090C] border border-emerald-500/30 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-300 font-bold">
              Input Live da Producer-AI Pro → ACE-Step
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                manualOverride
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                  : preparedPrompt.usedProducerProPrompt
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {manualOverride
                ? 'Modificato Manualmente'
                : preparedPrompt.usedProducerProPrompt
                ? `Sincronizzato: ${result?.trackTitle || 'Prompt Generato'}`
                : 'Auto-Fallback (genera con Producer-AI Pro per prompt completo)'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {manualOverride && (
              <button
                type="button"
                onClick={() => setManualOverride(false)}
                className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] cursor-pointer"
              >
                Ripristina da Producer-AI Pro
              </button>
            )}
            {onRequestGeneratePrompt && (
              <button
                type="button"
                disabled={isGeneratingPrompt || busyAction !== null}
                onClick={onRequestGeneratePrompt}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {isGeneratingPrompt ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                {preparedPrompt.usedProducerProPrompt
                  ? 'Rigenera Prompt Producer-AI Pro'
                  : 'Genera con Producer-AI Pro'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
              Prompt Stile / Sound Design (`caption`)
            </label>
            <textarea
              rows={4}
              value={activeCaption}
              onChange={(e) => {
                if (!manualOverride) setManualLyrics(preparedPrompt.lyrics);
                setManualOverride(true);
                setManualCaption(e.target.value);
              }}
              className="w-full rounded-lg bg-[#0B0E14] border border-[#1E2433] px-3 py-2 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-emerald-400/50"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
              Metatags Struttura &amp; Testo (`lyrics` · {config.vocalMode === 'instrumental' ? 'Modalità Strumentale' : 'Modalità Vocale'})
            </label>
            <textarea
              rows={4}
              value={activeLyrics}
              onChange={(e) => {
                if (!manualOverride) setManualCaption(preparedPrompt.caption);
                setManualOverride(true);
                setManualLyrics(e.target.value);
              }}
              className="w-full rounded-lg bg-[#0B0E14] border border-[#1E2433] px-3 py-2 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-emerald-400/50"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-[11px] text-slate-300">
          {config.vocalMode === 'instrumental' && (
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={injectArrangementInCaption}
                onChange={(e) => setInjectArrangementInCaption(e.target.checked)}
                className="accent-emerald-400"
              />
              <span>
                Inietta metatags `[Intro/Drop/Outro]` nella Caption mantenendo `[Instrumental]` (zero voci casuali)
              </span>
            </label>
          )}
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={preserveCaption}
              onChange={(e) => setPreserveCaption(e.target.checked)}
              className="accent-emerald-400"
            />
            <span>
              Blocca Caption esatta di Producer-AI Pro (impedisce a 5Hz LM CoT di riscriverla)
            </span>
          </label>
        </div>
      </div>

      {/* Duration, Solver, Steps & Ableton Auto-Workflow */}
      <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Durata</span>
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

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Solver DiT</label>
            <select
              value={solver}
              onChange={(e) => setSolver(e.target.value as AceStepSolver)}
              className="w-full rounded-lg bg-[#0B0E14] border border-[#1E2433] px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            >
              {SOLVERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Inference Steps</label>
            <select
              value={inferenceSteps}
              onChange={(e) => setInferenceSteps(Number(e.target.value))}
              className="w-full rounded-lg bg-[#0B0E14] border border-[#1E2433] px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            >
              <option value={0}>Auto (8 Turbo / 50 Base)</option>
              <option value={8}>8 Steps (Fast Turbo)</option>
              <option value={16}>16 Steps</option>
              <option value={32}>32 Steps</option>
              <option value={50}>50 Steps (High Quality Base)</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-4 sm:pt-0">
            <input
              type="checkbox"
              checked={useLm}
              disabled={!hasLm}
              onChange={(e) => setUseLm(e.target.checked)}
              className="accent-emerald-400"
            />
            <span className={!hasLm ? 'opacity-50' : ''}>Usa 5Hz LM CoT</span>
          </label>
        </div>

        {/* Trained LoRA / LoKR Adapter Selection for Inference */}
        <div className="pt-3 border-t border-[#1E2433] grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-[11px] font-mono text-fuchsia-300 mb-1">
              Modello LoRA / LoKR Personalizzato (opz.)
            </label>
            <select
              value={selectedAdapter}
              onChange={(e) => setSelectedAdapter(e.target.value)}
              className="w-full rounded-lg bg-[#0B0E14] border border-fuchsia-500/30 px-2.5 py-1.5 text-xs text-slate-100 font-mono"
            >
              <option value="">Nessun Adapter LoRA (Modello Base)</option>
              {installedAdapters.map((ad) => (
                <option key={ad} value={ad}>
                  {ad}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span className="text-[11px] font-mono text-slate-400">Peso Adapter (adapter_scale)</span>
              <span className="font-mono text-fuchsia-300">{adapterScale.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              disabled={!selectedAdapter}
              value={adapterScale}
              onChange={(e) => setAdapterScale(Number(e.target.value))}
              className="w-full accent-fuchsia-400 disabled:opacity-40"
            />
          </div>
        </div>

        {/* Ableton Live DAW Post-Processing Options */}
        <div className="pt-3 border-t border-[#1E2433] flex flex-wrap gap-4 text-xs text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoTransferAbleton}
              onChange={(e) => setAutoTransferAbleton(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Trasferisci automaticamente in Ableton Live dopo la generazione WAV</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeCompanionMidi}
              onChange={(e) => setIncludeCompanionMidi(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Crea anche 4 tracce MIDI + strumenti nativi DAW (Drum Rack, Operator, Wavetable, Drift)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeNativeMixChain}
              onChange={(e) => setIncludeNativeMixChain(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Inserisci catena Mix &amp; Master nativa (Utility, EQ Eight, Saturator, Glue, Limiter)</span>
          </label>
        </div>
      </div>

      {/* Generation Progress & Errors */}
      {progress && progress.scope === 'generate' && (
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

      {abletonMsg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-4 py-2.5 text-xs text-emerald-200">
          {abletonMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-4 py-2.5 text-xs text-rose-200 flex flex-wrap items-center justify-between gap-2">
          <span>{errorMsg}</span>
          {needsScriptUpdate && (
            <button
              type="button"
              onClick={() => void window.electronAPI?.installAbletonScript?.()}
              className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-semibold cursor-pointer"
            >
              Aggiorna Remote Script Ableton
            </button>
          )}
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
              {activeEngine === 'ace-flash'
                ? 'Genera Brano 48kHz (ACE Music V1 Flash)'
                : `Genera File WAV Locale (${taskType})`}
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

      {/* Audio Output Player + Ableton DAW Transfer Card */}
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
                disabled={busyAction !== null}
                onClick={() => {
                  if (lastOutput.filePath) {
                    void handleTransferToAbleton(
                      lastOutput.filePath,
                      result?.trackTitle || config.subGenre
                    );
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-gradient-to-r from-amber-500/25 to-emerald-500/25 hover:brightness-110 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              >
                <AudioLines className="h-3.5 w-3.5" />
                Trasferisci WAV in Ableton &amp; Lavora con Strumenti DAW
              </button>
              <button
                type="button"
                onClick={() => void handleSaveWavAs()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] cursor-pointer"
              >
                <Save className="h-3 w-3" />
                Salva WAV con nome...
              </button>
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
                Mostra WAV
              </button>
            </div>
          </div>
          <audio controls src={audioUrl} className="w-full h-10" />
        </div>
      )}

      {/* Unlimited WAV Dataset Analyzer & 1-Click LoRA Trainer */}
      <AceStepTrainerPanel
        activeOllamaModel={config.ollamaModel}
        defaultStyleHint={`${config.subGenre}${config.moods.length ? `, ${config.moods.join(', ')}` : ''}`}
        onAdapterTrained={(name) => {
          setSelectedAdapter(name);
          void refreshStatus();
        }}
      />
    </section>
  );
};
