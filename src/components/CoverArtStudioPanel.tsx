import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Save,
  Settings2,
  Sparkles,
} from 'lucide-react';
import type {
  CoverArtCloudSettings,
  CoverArtEngine,
  CoverArtGenerateResult,
  CoverArtLocalStatus,
  CoverArtProgressEvent,
} from '../types/coverArt.ts';
import {
  loadCoverArtCloudSettings,
  loadCoverArtEngine,
  saveCoverArtCloudSettings,
  saveCoverArtEngine,
} from '../utils/coverArtSettings.ts';

interface CoverArtStudioPanelProps {
  prompt: string;
  activeOllamaModel?: string;
}

export const CoverArtStudioPanel: React.FC<CoverArtStudioPanelProps> = ({
  prompt,
  activeOllamaModel,
}) => {
  const [engine, setEngine] = useState<CoverArtEngine>(() => loadCoverArtEngine());
  const [cloudSettings, setCloudSettings] = useState<CoverArtCloudSettings>(() =>
    loadCoverArtCloudSettings()
  );
  const [showCloudConfig, setShowCloudConfig] = useState(false);
  const [customPrompt, setCustomPrompt] = useState(prompt);
  const [localStatus, setLocalStatus] = useState<CoverArtLocalStatus | null>(null);
  const [progress, setProgress] = useState<CoverArtProgressEvent | null>(null);
  const [busy, setBusy] = useState<'setup' | 'generate' | null>(null);
  const [result, setResult] = useState<CoverArtGenerateResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setCustomPrompt(prompt);
  }, [prompt]);

  const refreshLocalStatus = useCallback(async () => {
    if (!window.electronAPI?.getCoverArtStatus) return;
    try {
      const st = await window.electronAPI.getCoverArtStatus();
      setLocalStatus(st);
    } catch {
      // ignore outside Electron
    }
  }, []);

  useEffect(() => {
    void refreshLocalStatus();
  }, [refreshLocalStatus]);

  useEffect(() => {
    const unsub = window.electronAPI?.onCoverArtProgress?.((ev) => {
      setProgress(ev);
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const handleEngineChange = (next: CoverArtEngine) => {
    setEngine(next);
    saveCoverArtEngine(next);
    setErrorMsg(null);
    if (next === 'cloudflare-flux' && localStatus?.hasPrivateCloudflare) {
      setShowCloudConfig(false);
    } else if (next !== 'local-sdxl') {
      setShowCloudConfig(true);
    }
  };

  const updateCloudField = <K extends keyof CoverArtCloudSettings>(
    key: K,
    val: CoverArtCloudSettings[K]
  ) => {
    setCloudSettings((prev) => {
      const next = { ...prev, [key]: val };
      saveCoverArtCloudSettings(next);
      return next;
    });
  };

  const handleSetupLocal = async () => {
    if (!window.electronAPI?.setupCoverArtLocal) return;
    setBusy('setup');
    setErrorMsg(null);
    setProgress({ scope: 'setup', pct: 5, message: 'Avvio installazione SDXL-Turbo locale...' });
    try {
      const res = await window.electronAPI.setupCoverArtLocal();
      if (!res.ok) {
        setErrorMsg(res.error || 'Setup locale immagini fallito.');
      }
      await refreshLocalStatus();
    } finally {
      setBusy(null);
    }
  };

  const handleGenerate = async () => {
    if (!window.electronAPI?.generateCoverArt) {
      setErrorMsg('La generazione immagini richiede l’app desktop Electron.');
      return;
    }
    setBusy('generate');
    setErrorMsg(null);
    setProgress({ scope: 'generate', pct: 10, message: 'Generazione Cover Art in corso...' });
    try {
      const res = await window.electronAPI.generateCoverArt({
        prompt: customPrompt,
        engine,
        width: 768,
        height: 768,
        steps: engine === 'local-sdxl' ? 4 : 6,
        activeOllamaModel,
        cloudSettings,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Generazione immagine non riuscita.');
      } else {
        setResult(res);
      }
    } finally {
      setBusy(null);
    }
  };

  const localReady = Boolean(localStatus?.hasDiffusers && localStatus?.hasSdxlModel);

  return (
    <div className="pt-2.5 border-t border-[#1E2433] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-amber-200">
          <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
          <span>Genera Immagine Cover Art</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={engine}
            onChange={(e) => handleEngineChange(e.target.value as CoverArtEngine)}
            className="rounded-md bg-[#0D1119] border border-[#1E2433] px-2 py-1 text-[10px] font-mono text-slate-200"
          >
            <option value="local-sdxl">Locale RTX GPU (SDXL-Turbo · Illimitato)</option>
            <option value="cloudflare-flux">Cloudflare AI (Account Personale)</option>
            <option value="huggingface-flux">Hugging Face (Token Personale)</option>
            <option value="openai-compatible">OpenAI / Custom API</option>
          </select>

          <button
            type="button"
            onClick={() => setShowCloudConfig((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md bg-[#121620] hover:bg-[#1B2232] border border-[#1E2433] px-2 py-1 text-[10px] font-mono text-slate-300 cursor-pointer"
            title="Configura credenziali Cloud personali"
          >
            <Settings2 className="h-3 w-3 text-cyan-400" />
            Cloud Keys
          </button>
        </div>
      </div>

      {/* Personal Cloud BYOK Settings */}
      {showCloudConfig && (
        <div className="rounded-lg bg-[#0B0E14] border border-cyan-500/30 p-2.5 space-y-2 text-[11px]">
          <div className="flex items-center gap-1.5 text-cyan-300 font-mono text-[10px]">
            <Cloud className="h-3 w-3" />
            <span>Credenziali Cloud Personali (salvate solo sul tuo PC)</span>
          </div>

          {engine === 'cloudflare-flux' && (
            <div className="space-y-1.5">
              {localStatus?.hasPrivateCloudflare && (
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-emerald-300">
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  <span>Account Cloudflare privato configurato in locale sul tuo PC (non su GitHub)</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={cloudSettings.cloudflareAccountId}
                  onChange={(e) => updateCloudField('cloudflareAccountId', e.target.value)}
                  placeholder={localStatus?.hasPrivateCloudflare ? 'Account ID già salvato in privato' : 'Cloudflare Account ID'}
                  className="rounded bg-[#07090D] border border-[#1E2433] px-2 py-1 text-[11px] text-slate-200 font-mono"
                />
                <input
                  type="password"
                  value={cloudSettings.cloudflareApiToken}
                  onChange={(e) => updateCloudField('cloudflareApiToken', e.target.value)}
                  placeholder={localStatus?.hasPrivateCloudflare ? 'Token già salvato in privato' : 'Cloudflare Workers AI Token'}
                  className="rounded bg-[#07090D] border border-[#1E2433] px-2 py-1 text-[11px] text-slate-200 font-mono"
                />
              </div>
            </div>
          )}

          {engine === 'huggingface-flux' && (
            <input
              type="password"
              value={cloudSettings.huggingfaceToken}
              onChange={(e) => updateCloudField('huggingfaceToken', e.target.value)}
              placeholder="Hugging Face Token (hf_...)"
              className="w-full rounded bg-[#07090D] border border-[#1E2433] px-2 py-1 text-[11px] text-slate-200 font-mono"
            />
          )}

          {engine === 'openai-compatible' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={cloudSettings.customEndpointUrl}
                onChange={(e) => updateCloudField('customEndpointUrl', e.target.value)}
                placeholder="https://api.openai.com"
                className="rounded bg-[#07090D] border border-[#1E2433] px-2 py-1 text-[11px] text-slate-200 font-mono"
              />
              <input
                type="text"
                value={cloudSettings.customModel}
                onChange={(e) => updateCloudField('customModel', e.target.value)}
                placeholder="dall-e-3 / gpt-image-1"
                className="rounded bg-[#07090D] border border-[#1E2433] px-2 py-1 text-[11px] text-slate-200 font-mono"
              />
              <input
                type="password"
                value={cloudSettings.customApiKey}
                onChange={(e) => updateCloudField('customApiKey', e.target.value)}
                placeholder="API Key"
                className="rounded bg-[#07090D] border border-[#1E2433] px-2 py-1 text-[11px] text-slate-200 font-mono"
              />
            </div>
          )}

          {engine === 'local-sdxl' && (
            <p className="text-[10px] text-slate-400">
              In modalità <strong>Locale RTX GPU</strong> non servono account o token: usa la tua GPU senza limiti giornalieri.
            </p>
          )}
        </div>
      )}

      {/* Local SDXL Setup Status */}
      {engine === 'local-sdxl' && !localReady && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0B0E14] border border-amber-500/30 px-2.5 py-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-amber-200">
            <Cpu className="h-3.5 w-3.5 text-amber-400" />
            SDXL-Turbo non ancora scaricato ({localStatus?.gpuDetected || 'GPU'})
          </span>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleSetupLocal()}
            className="inline-flex items-center gap-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 px-2.5 py-1 text-[10px] font-bold text-amber-200 cursor-pointer disabled:opacity-50"
          >
            {busy === 'setup' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
            Installa Motore Locale (~3.5 GB)
          </button>
        </div>
      )}

      {engine === 'local-sdxl' && localReady && (
        <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-emerald-300">
          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
          <span>SDXL-Turbo Locale Pronto ({localStatus?.gpuDetected}) · Zero Limiti</span>
        </div>
      )}

      <textarea
        rows={2}
        value={customPrompt}
        onChange={(e) => setCustomPrompt(e.target.value)}
        placeholder="Prompt immagine Cover Art..."
        className="w-full rounded-lg bg-[#0B0E14] border border-[#1E2433] px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-amber-400/40"
      />

      {progress && (
        <div className="rounded-lg bg-slate-900/90 border border-amber-500/35 p-2 space-y-1">
          <div className="flex justify-between text-[10px]">
            <span className="text-amber-200 truncate pr-2">{progress.message}</span>
            <span className="font-mono text-amber-300 font-bold">{progress.pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-fuchsia-400 transition-all duration-300"
              style={{ width: `${progress.pct}%` }}
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg bg-rose-500/10 border border-rose-500/35 px-2.5 py-1.5 text-[11px] text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy !== null || !customPrompt.trim()}
          onClick={() => void handleGenerate()}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-fuchsia-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110 cursor-pointer disabled:opacity-50"
        >
          {busy === 'generate' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Creazione Cover Art...
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Genera Cover Art ({engine === 'local-sdxl' ? 'Locale' : 'Cloud'})
            </>
          )}
        </button>

        {result?.ok && result.filePath && (
          <>
            <button
              type="button"
              onClick={() => void window.electronAPI?.saveCoverArtAs?.(result.filePath!)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-2.5 py-1.5 text-[11px] text-slate-200 cursor-pointer"
            >
              <Save className="h-3 w-3" />
              Salva PNG
            </button>
            <button
              type="button"
              onClick={() => void window.electronAPI?.openCoverArtDir?.()}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-300 cursor-pointer"
            >
              <FolderOpen className="h-3 w-3" />
            </button>
          </>
        )}
      </div>

      {result?.ok && result.imageBase64 && (
        <div className="rounded-lg overflow-hidden border border-amber-500/40 bg-black">
          <img
            src={`data:${result.mimeType || 'image/png'};base64,${result.imageBase64}`}
            alt="Generated Cover Art"
            className="w-full max-h-72 object-contain mx-auto"
          />
        </div>
      )}
    </div>
  );
};
