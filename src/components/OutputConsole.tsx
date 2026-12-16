import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Database,
  Disc3,
  Download,
  ExternalLink,
  FastForward,
  GitCompare,
  Image,
  Loader2,
  RefreshCw,
  Sparkles,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import {
  buildEpReleasePack,
  buildSunoExtendPrompt,
  formatDurationMmSs,
  getEffectiveDurationSec,
  getSunoSettings,
  STEM_LAYER_SPECS,
} from '../utils/producerBrain.ts';
import { EpPackModal } from './EpPackModal.tsx';
import { CoverArtStudioPanel } from './CoverArtStudioPanel.tsx';
import type {
  EpReleasePack,
  FeedbackVote,
  GeneratedPromptResult,
  ProducerConfig,
  QualityReport,
  StemLayerTarget,
} from '../types/producer.ts';

interface OutputConsoleProps {
  config: ProducerConfig;
  result: GeneratedPromptResult | null;
  quality: QualityReport | null;
  isGenerating: boolean;
  onGenerate: () => void;
  onAddToAB: (entry: { label: string; result: GeneratedPromptResult }) => void;
  currentVote: FeedbackVote;
  onVote: (vote: 'up' | 'down') => void;
  learnedCount: number;
  onExportDataset: () => void;
  communityOptIn: boolean;
  onToggleCommunityOptIn: (enabled: boolean) => void;
  communityEndpoint: string;
  onSyncCommunity: () => Promise<{ ok: boolean; added: number; error?: string }>;
  cloudShareState?: 'idle' | 'uploading' | 'shared' | 'error';
  cloudShareError?: string | null;
  onChangeStemTarget?: (stem: StemLayerTarget) => void;
  onOpenAceStep?: () => void;
}

interface ElectronExportBridge {
  exportFile?: (payload: {
    defaultName: string;
    content: string;
    filters?: { name: string; extensions: string[] }[];
  }) => Promise<{ saved: boolean; filePath?: string }>;
}

type CopyTarget = 'title' | 'style' | 'arrangement' | 'exclude' | 'cover' | 'extend' | null;

export const OutputConsole: React.FC<OutputConsoleProps> = ({
  config,
  result,
  quality,
  isGenerating,
  onGenerate,
  onAddToAB,
  currentVote,
  onVote,
  learnedCount,
  onExportDataset,
  communityOptIn,
  onToggleCommunityOptIn,
  communityEndpoint,
  onSyncCommunity,
  cloudShareState = 'idle',
  cloudShareError = null,
  onChangeStemTarget,
  onOpenAceStep,
}) => {
  const [copiedField, setCopiedField] = useState<CopyTarget>(null);
  const [notesOpen, setNotesOpen] = useState<boolean>(true);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [extendTarget, setExtendTarget] = useState<'drop2' | 'outro' | null>(null);
  const [epPack, setEpPack] = useState<EpReleasePack | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [sendingSuno, setSendingSuno] = useState(false);

  const handleSendToSuno = async () => {
    if (!result) return;
    setSendingSuno(true);
    try {
      if (window.electronAPI?.openSunoBridge) {
        await window.electronAPI.openSunoBridge({
          trackTitle: result.trackTitle || config.subGenre,
          stylePrompt: result.stylePrompt,
          arrangementAndLyrics: result.arrangementAndLyrics,
          excludePrompt: result.excludePrompt,
          isInstrumental: config.vocalMode === 'instrumental',
          sunoSettings: getSunoSettings(config),
        });
      } else {
        await navigator.clipboard.writeText(result.stylePrompt).catch(() => {});
        window.open('https://suno.com/create', '_blank', 'noopener,noreferrer');
      }
    } finally {
      setSendingSuno(false);
    }
  };

  const handleCopy = async (text: string, field: CopyTarget) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1600);
    } catch {
      // Clipboard fallback ignored if denied
    }
  };

  const formatExportContent = (format: 'txt' | 'md' | 'json'): string => {
    if (!result) return '';
    if (format === 'json') {
      return JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          config: {
            targetPlatform: config.targetPlatform,
            mainGenre: config.mainGenre,
            subGenre: config.subGenre,
            bpm: config.bpm,
            key: config.key,
            energy: config.energy,
            groove: config.groove,
            sunoSettings: config.targetPlatform === 'suno' ? getSunoSettings(config) : undefined,
          },
          result,
          quality,
        },
        null,
        2,
      );
    }

    if (format === 'md') {
      const notesMd =
        result.producerNotes.length > 0
          ? result.producerNotes.map((n) => `- ${n}`).join('\n')
          : '- None';
      return [
        `# ${result.trackTitle || config.subGenre} — ${config.subGenre} (${config.bpm} BPM)`,
        '',
        `- **Platform**: ${result.targetPlatform.toUpperCase()}`,
        `- **Engine**: ${result.engineUsed}${result.modelName ? ` (${result.modelName})` : ''}`,
        `- **Club-Readiness Score**: ${quality ? `${quality.overallScore}/100` : 'N/A'}`,
        '',
        '## Style Prompt',
        '```',
        result.stylePrompt,
        '```',
        '',
        '## Arrangement & Metatags / Lyrics',
        '```',
        result.arrangementAndLyrics,
        '```',
        '',
        '## Exclude / Negative Prompt',
        '```',
        result.excludePrompt || '(none)',
        '```',
        '',
        '## Producer Notes',
        notesMd,
        '',
      ].join('\n');
    }

    return [
      `PRODUCER ELECTRO // ${result.trackTitle || config.subGenre} — ${config.subGenre.toUpperCase()} (${config.bpm} BPM | ${config.key})`,
      `PLATFORM: ${result.targetPlatform.toUpperCase()} | ENGINE: ${result.engineUsed}`,
      `SCORE: ${quality ? `${quality.overallScore}/100` : 'N/A'}`,
      '',
      '=== TRACK TITLE ===',
      result.trackTitle || config.subGenre,
      '',
      '=== STYLE PROMPT ===',
      result.stylePrompt,
      '',
      '=== ARRANGEMENT & METATAGS / LYRICS ===',
      result.arrangementAndLyrics,
      '',
      '=== EXCLUDE / NEGATIVE PROMPT ===',
      result.excludePrompt || '(none)',
      '',
      '=== PRODUCER NOTES ===',
      ...result.producerNotes.map((n) => `* ${n}`),
    ].join('\n');
  };

  const handleExport = async (format: 'txt' | 'md' | 'json') => {
    if (!result) return;
    const content = formatExportContent(format);
    const slug = config.subGenre.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const defaultName = `producer-electro-${slug}-${config.bpm}bpm.${format}`;

    const electronAPI = (window as Window & { electronAPI?: ElectronExportBridge }).electronAPI;
    if (electronAPI?.exportFile) {
      try {
        const res = await electronAPI.exportFile({
          defaultName,
          content,
          filters: [{ name: format.toUpperCase(), extensions: [format] }],
        });
        if (res.saved) {
          setExportStatus(`Saved .${format}`);
          setTimeout(() => setExportStatus(null), 2200);
        }
        return;
      } catch {
        // Fallback to browser download
      }
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportStatus(`Downloaded .${format}`);
    setTimeout(() => setExportStatus(null), 2200);
  };

  const handleSaveAB = () => {
    if (!result) return;
    const label = `${config.subGenre} · ${config.bpm} BPM (${config.targetPlatform.toUpperCase()})`;
    onAddToAB({ label, result });
  };

  const styleLen = result?.stylePrompt.length ?? 0;
  const maxChars = config.sunoMaxChars;
  const budgetPct = Math.min(100, Math.round((styleLen / maxChars) * 100));
  const overBudget = config.targetPlatform === 'suno' && styleLen > maxChars;

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-400';
    if (score >= 65) return 'text-cyan-400';
    if (score >= 45) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getBarColor = (score: number) => {
    if (score >= 85) return 'bg-emerald-400';
    if (score >= 65) return 'bg-cyan-400';
    if (score >= 45) return 'bg-amber-400';
    return 'bg-rose-400';
  };

  return (
    <aside className="studio-rack rounded-2xl p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#1E2433] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30">
            <Terminal className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
              Output Console
            </h2>
            <p className="font-mono text-[10px] text-slate-400">
              {config.targetPlatform.toUpperCase()} · {config.generationMode.toUpperCase()} ENGINE
            </p>
          </div>
        </div>

        {result && (
          <span className="rounded-full bg-[#08090C] border border-[#1E2433] px-2.5 py-0.5 font-mono text-[10px] text-cyan-300">
            {result.engineUsed === 'ollama' ? result.modelName || 'OLLAMA' : 'INSTANT'}
          </span>
        )}
      </div>

      {/* Stem-Layer Prompt Mode */}
      {onChangeStemTarget && (
        <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-300">
              Suno Stem-Layer Mode
            </span>
            <span className="font-mono text-[9px] text-cyan-400">
              {(config.stemTarget ?? 'full') === 'full'
                ? 'Full Track'
                : `Isola: ${STEM_LAYER_SPECS[config.stemTarget ?? 'full'].label}`}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(STEM_LAYER_SPECS) as StemLayerTarget[]).map((stemKey) => {
              const active = (config.stemTarget ?? 'full') === stemKey;
              return (
                <button
                  key={stemKey}
                  type="button"
                  onClick={() => onChangeStemTarget(stemKey)}
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-semibold'
                      : 'bg-[#0D1017] border-[#1E2433] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {STEM_LAYER_SPECS[stemKey].label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Primary Generate Button */}
      <button
        type="button"
        onClick={onGenerate}
        disabled={isGenerating}
        className={`w-full relative overflow-hidden rounded-xl py-3.5 px-4 font-semibold text-sm tracking-wide uppercase transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
          isGenerating
            ? 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 cursor-wait'
            : 'bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-slate-950 shadow-[0_0_24px_rgba(6,182,212,0.35)] hover:shadow-[0_0_32px_rgba(16,185,129,0.5)] hover:brightness-110 active:scale-[0.99]'
        }`}
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Synthesizing Prompt...</span>
            <span className="flex items-end gap-0.5 h-3.5 ml-1">
              <span className="w-1 bg-cyan-300 rounded-full animate-pulse h-2" />
              <span className="w-1 bg-cyan-300 rounded-full animate-pulse h-3.5" />
              <span className="w-1 bg-cyan-300 rounded-full animate-pulse h-2.5" />
            </span>
          </>
        ) : (
          <>
            <Zap className="h-4 w-4" />
            <span>Generate Prompt</span>
          </>
        )}
      </button>

      {!result ? (
        <div className="rounded-xl bg-[#08090C] border border-dashed border-[#1E2433] p-8 text-center space-y-2">
          <Sparkles className="h-6 w-6 text-slate-600 mx-auto" />
          <p className="text-xs font-medium text-slate-300">Studio Console Armed</p>
          <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
            Configure your genre, gear, mix rack, and arrangement, then hit{' '}
            <span className="text-cyan-400 font-mono">GENERATE PROMPT</span>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Track Title Box */}
          <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Track Title
              </span>
              <button
                type="button"
                onClick={() => handleCopy(result.trackTitle || config.subGenre, 'title')}
                className="inline-flex items-center gap-1 rounded-md bg-[#161B26] hover:bg-[#1E2433] border border-[#263044] px-2 py-1 text-[10px] font-mono text-slate-200 transition-colors cursor-pointer"
              >
                {copiedField === 'title' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy Title</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-sm font-bold tracking-wide text-white select-all">
              {result.trackTitle || config.subGenre}
            </p>
          </div>

          {/* Suno v6 UI Settings Strip */}
          {config.targetPlatform === 'suno' && (() => {
            const suno = getSunoSettings(config);
            const dur = formatDurationMmSs(getEffectiveDurationSec(config));
            return (
              <div className="rounded-xl bg-[#08090C] border border-cyan-500/25 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    Suno UI Settings &amp; Engine Audio
                  </span>
                  <div className="flex items-center gap-1.5">
                    {onOpenAceStep && (
                      <button
                        type="button"
                        onClick={onOpenAceStep}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-200 transition-all cursor-pointer"
                        title="Genera file WAV offline in locale con acestep.cpp"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Genera WAV Locale</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSendToSuno}
                      disabled={sendingSuno}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {sendingSuno ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <ExternalLink className="h-3 w-3" />
                      )}
                      <span>Invia a Suno</span>
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                  <span className="rounded-md bg-[#121620] border border-[#1E2433] px-2 py-0.5 text-slate-200">
                    Vocal Gender: <strong className="text-cyan-300 capitalize">{suno.vocalGender}</strong>
                  </span>
                  <span className="rounded-md bg-[#121620] border border-[#1E2433] px-2 py-0.5 text-slate-200">
                    Duration: <strong className="text-cyan-300">{dur}</strong>
                  </span>
                  <span className="rounded-md bg-[#121620] border border-[#1E2433] px-2 py-0.5 text-slate-200">
                    Max Mode: <strong className={suno.maxMode ? 'text-emerald-300' : 'text-slate-400'}>{suno.maxMode ? 'ON' : 'OFF'}</strong>
                  </span>
                  <span className="rounded-md bg-[#121620] border border-[#1E2433] px-2 py-0.5 text-slate-200">
                    Weirdness: <strong className="text-amber-300">{suno.weirdness}%</strong>
                  </span>
                  <span className="rounded-md bg-[#121620] border border-[#1E2433] px-2 py-0.5 text-slate-200">
                    Style Influence: <strong className="text-cyan-300">{suno.styleInfluence}%</strong>
                  </span>
                  <span className="rounded-md bg-[#121620] border border-[#1E2433] px-2 py-0.5 text-slate-200">
                    Variety: <strong className="text-emerald-300">{suno.variety}%</strong>
                  </span>
                  <span className="rounded-md bg-[#121620] border border-[#1E2433] px-2 py-0.5 text-slate-200">
                    Personalize: <strong className={suno.personalize ? 'text-indigo-300' : 'text-slate-400'}>{suno.personalize ? 'ON' : 'OFF'}</strong>
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Style Prompt Box */}
          <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  Style Prompt
                </span>
                {config.targetPlatform === 'udio' ? (
                  <span className="rounded bg-indigo-500/15 border border-indigo-400/30 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300">
                    UDIO TAGS
                  </span>
                ) : (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] border ${
                      overBudget
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    }`}
                  >
                    {styleLen} / {maxChars} CHARS
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleCopy(result.stylePrompt, 'style')}
                className="inline-flex items-center gap-1 rounded-md bg-[#121620] hover:bg-[#1B2232] border border-[#1E2433] px-2 py-1 font-mono text-[10px] text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                {copiedField === 'style' ? (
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

            {config.targetPlatform === 'suno' && (
              <div className="h-1.5 w-full rounded-full bg-[#141925] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    overBudget
                      ? 'bg-rose-500'
                      : budgetPct > 85
                        ? 'bg-amber-400'
                        : 'bg-cyan-400'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            )}

            {/* Zona Peso Massimo: Top 5 Tokens */}
            {result.stylePrompt.trim() && (
              <div className="rounded-lg bg-[#0D1017] border border-amber-500/25 p-2 space-y-1.5">
                <span className="block font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  Zona Peso Massimo (Primi 5 Token — Suno v6 / Udio)
                </span>
                <div className="flex flex-wrap gap-1">
                  {result.stylePrompt
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .slice(0, 5)
                    .map((tok, i) => (
                      <span
                        key={`${tok}-${i}`}
                        className="rounded bg-amber-500/15 border border-amber-400/35 px-1.5 py-0.5 font-mono text-[10px] text-amber-200"
                      >
                        #{i + 1} {tok}
                      </span>
                    ))}
                </div>
              </div>
            )}

            <p className="font-mono text-xs leading-relaxed text-slate-100 whitespace-pre-wrap select-all">
              {result.stylePrompt}
            </p>
          </div>

          {/* Arrangement & Metatags / Lyrics Box */}
          <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                Arrangement &amp; Metatags / Lyrics
              </span>
              <button
                type="button"
                onClick={() => handleCopy(result.arrangementAndLyrics, 'arrangement')}
                className="inline-flex items-center gap-1 rounded-md bg-[#121620] hover:bg-[#1B2232] border border-[#1E2433] px-2 py-1 font-mono text-[10px] text-slate-300 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                {copiedField === 'arrangement' ? (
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
            <pre className="font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap max-h-56 overflow-y-auto select-all">
              {result.arrangementAndLyrics}
            </pre>
          </div>

          {/* Exclude / Negative Prompt Box */}
          <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                Exclude / Negative Prompt
              </span>
              <button
                type="button"
                onClick={() => handleCopy(result.excludePrompt, 'exclude')}
                disabled={!result.excludePrompt}
                className="inline-flex items-center gap-1 rounded-md bg-[#121620] hover:bg-[#1B2232] border border-[#1E2433] px-2 py-1 font-mono text-[10px] text-slate-300 hover:text-rose-300 disabled:opacity-40 transition-colors cursor-pointer"
              >
                {copiedField === 'exclude' ? (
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
            <p className="font-mono text-xs text-slate-300 whitespace-pre-wrap select-all">
              {result.excludePrompt || 'No exclusions specified.'}
            </p>
          </div>

          {/* Cover Art Prompt Box */}
          {result.coverArtPrompt && (
            <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  <Image className="h-3.5 w-3.5" />
                  Cover Art Prompt
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(result.coverArtPrompt!, 'cover')}
                  className="inline-flex items-center gap-1 rounded-md bg-[#121620] hover:bg-[#1B2232] border border-[#1E2433] px-2 py-1 font-mono text-[10px] text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {copiedField === 'cover' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      COPIED
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      COPY COVER
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-amber-100/85 leading-relaxed select-all">
                {result.coverArtPrompt}
              </p>
              <CoverArtStudioPanel
                prompt={result.coverArtPrompt}
                activeOllamaModel={config.ollamaModel}
              />
            </div>
          )}

          {/* Suno Extend Continuity + Release EP Pack */}
          <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                <FastForward className="h-3.5 w-3.5" />
                Suno Extend &amp; EP Pack
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setExtendTarget((v) => (v === 'drop2' ? null : 'drop2'))}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    extendTarget === 'drop2'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-[#0D1017] border-[#1E2433] text-slate-300 hover:border-cyan-500/40'
                  }`}
                >
                  Extend Drop 2
                </button>
                <button
                  type="button"
                  onClick={() => setExtendTarget((v) => (v === 'outro' ? null : 'outro'))}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    extendTarget === 'outro'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-[#0D1017] border-[#1E2433] text-slate-300 hover:border-cyan-500/40'
                  }`}
                >
                  Extend DJ Outro
                </button>
                <button
                  type="button"
                  onClick={() => setEpPack(buildEpReleasePack(config, result))}
                  className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-400/40 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 hover:brightness-110 cursor-pointer"
                >
                  <Disc3 className="h-3 w-3" />
                  Release / EP (3x)
                </button>
              </div>
            </div>

            {extendTarget && (() => {
              const ext = buildSunoExtendPrompt(config, result, extendTarget);
              return (
                <div className="rounded-lg bg-[#0D1017] border border-cyan-500/30 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-cyan-300">
                      Suno Extend ({extendTarget === 'drop2' ? 'Drop 2' : 'DJ Outro'}) — mantieni Style identico
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(ext.continuationTags, 'extend')}
                      className="inline-flex items-center gap-1 rounded bg-[#161B26] border border-[#263044] px-2 py-0.5 font-mono text-[10px] text-slate-200 cursor-pointer"
                    >
                      {copiedField === 'extend' ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          COPIED
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          COPY EXTEND
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="font-mono text-[10px] text-slate-300 whitespace-pre-wrap select-all">
                    {ext.continuationTags}
                  </pre>
                </div>
              );
            })()}
          </div>

          {/* Club-Readiness Quality Card */}
          {quality && (
            <div className="rounded-xl bg-[#0B0E15] border border-[#1E2433] p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-cyan-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Club-Readiness Quality
                  </span>
                </div>
                <div className="font-mono text-lg font-bold">
                  <span className={getScoreColor(quality.overallScore)}>
                    {quality.overallScore}
                  </span>
                  <span className="text-xs text-slate-500">/100</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Genre Coherence', val: quality.genreCoherence },
                  { label: 'Mix Clarity', val: quality.mixClarity },
                  { label: 'Token Efficiency', val: quality.tokenEfficiency },
                  { label: 'Club Readiness', val: quality.clubReadiness },
                ].map((metric) => (
                  <div key={metric.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{metric.label}</span>
                      <span className="font-mono text-slate-200">{metric.val}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#161B26] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${getBarColor(metric.val)}`}
                        style={{ width: `${Math.min(100, Math.max(0, metric.val))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {(quality.highlights.length > 0 || quality.warnings.length > 0) && (
                <div className="space-y-1.5 pt-1 border-t border-[#1E2433]">
                  {quality.highlights.map((item, idx) => (
                    <div key={`hl-${idx}`} className="flex items-start gap-1.5 text-[11px] text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                  {quality.warnings.map((warn, idx) => (
                    <div key={`warn-${idx}`} className="flex items-start gap-1.5 text-[11px] text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{warn}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Producer Notes Collapsible */}
          {result.producerNotes.length > 0 && (
            <div className="rounded-xl bg-[#08090C] border border-[#1E2433] overflow-hidden">
              <button
                type="button"
                onClick={() => setNotesOpen((v) => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-300 hover:bg-[#10131A] transition-colors cursor-pointer"
              >
                <span>Producer Notes ({result.producerNotes.length})</span>
                {notesOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>
              {notesOpen && (
                <ul className="px-3.5 pb-3 pt-1 space-y-1.5 border-t border-[#1E2433]">
                  {result.producerNotes.map((note, idx) => (
                    <li key={idx} className="text-[11px] text-slate-400 leading-relaxed flex gap-2">
                      <span className="font-mono text-cyan-500">›</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Export & A/B Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              {(['txt', 'md', 'json'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleExport(fmt)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0D1017] hover:bg-[#161B26] border border-[#1E2433] hover:border-cyan-500/40 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  .{fmt}
                </button>
              ))}
              {exportStatus && (
                <span className="font-mono text-[10px] text-emerald-400 ml-1">
                  {exportStatus}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveAB}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/40 px-3 py-1.5 text-xs font-medium text-indigo-200 transition-colors cursor-pointer"
            >
              <GitCompare className="h-3.5 w-3.5" />
              Save to A/B
            </button>
          </div>

          {/* Self-Learning Feedback & QLoRA Dataset Export */}
          <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                <Brain className="h-3.5 w-3.5 text-fuchsia-400" />
                <span>Self-Learning Memory</span>
              </div>
              <span className="font-mono text-[10px] text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/30 px-2 py-0.5 rounded-full">
                {learnedCount} Gold + 15 Base
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onVote('up')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                    currentVote === 'up'
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-[#0D1017] border-[#1E2433] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  Funziona (Impara)
                </button>
                <button
                  type="button"
                  onClick={() => onVote('down')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                    currentVote === 'down'
                      ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                      : 'bg-[#0D1017] border-[#1E2433] text-slate-300 hover:border-rose-500/40 hover:text-rose-300'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  Scarta
                </button>
              </div>

              <button
                type="button"
                onClick={onExportDataset}
                title="Esporta dataset ChatML JSONL pronto per fine-tuning Unsloth QLoRA su RTX 4060"
                className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/40 px-2.5 py-1.5 font-mono text-[10px] font-semibold text-fuchsia-200 transition-colors cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
                Dataset QLoRA .jsonl
              </button>
            </div>

            {/* Community Cloud Sync (Cloudflare Workers + D1) */}
            <div className="pt-2 border-t border-[#1E2433] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={communityOptIn}
                    onChange={(e) => onToggleCommunityOptIn(e.target.checked)}
                    className="rounded border-[#263044] bg-[#0D1017] accent-cyan-400"
                  />
                  <Cloud className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Condividi 👍 con Community (Anonimo)</span>
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    setSyncingCloud(true);
                    setCloudStatus(null);
                    try {
                      const res = await onSyncCommunity();
                      setCloudStatus(
                        res.ok
                          ? `+${res.added} Gold sync`
                          : res.error || 'Errore sync'
                      );
                    } finally {
                      setSyncingCloud(false);
                    }
                  }}
                  disabled={syncingCloud || !communityEndpoint.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0D1017] hover:bg-[#161B26] border border-[#1E2433] hover:border-cyan-500/40 px-2 py-1 font-mono text-[10px] text-cyan-300 disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${syncingCloud ? 'animate-spin' : ''}`} />
                  Sync Cloud
                </button>
              </div>

              {cloudShareState === 'uploading' && (
                <p className="font-mono text-[10px] text-cyan-300 flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Invio al database Cloud in corso...
                </p>
              )}
              {cloudShareState === 'shared' && (
                <p className="font-mono text-[10px] text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Condiviso nel database Cloud
                </p>
              )}
              {cloudShareState === 'error' && (
                <p className="font-mono text-[10px] text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="h-3 w-3 text-rose-400" />
                  Errore Cloud: {cloudShareError}
                </p>
              )}
              {cloudStatus && (
                <p className="font-mono text-[10px] text-cyan-300">{cloudStatus}</p>
              )}
            </div>
          </div>
        </div>
      )}
      <EpPackModal
        isOpen={Boolean(epPack)}
        pack={epPack}
        onClose={() => setEpPack(null)}
      />
    </aside>
  );
};
