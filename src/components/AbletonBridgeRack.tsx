import React, { useState } from 'react';
import {
  AudioLines,
  CheckCircle2,
  Cpu,
  Download,
  Layers,
  Loader2,
  Music,
  Play,
  RefreshCw,
  Sliders,
  Square,
  Zap,
} from 'lucide-react';
import type { ProducerConfig, StemLayerTarget } from '../types/producer.ts';
import { STEM_LAYER_SPECS } from '../utils/producerBrain.ts';

interface AbletonBridgeRackProps {
  config: ProducerConfig;
  onSelectStemForSuno: (stem: StemLayerTarget) => void;
}

const STEM_TRACK_OPTIONS: StemLayerTarget[] = [
  'kick-sub',
  'drums-perc',
  'bassline',
  'lead-arp',
  'pad-atmos',
  'vocals',
  'fx-risers',
];

export const AbletonBridgeRack: React.FC<AbletonBridgeRackProps> = ({
  config,
  onSelectStemForSuno,
}) => {
  const [status, setStatus] = useState<{
    connected: boolean;
    tempo?: number;
    trackCount?: number;
    masterDevices?: string[];
    error?: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installMsg, setInstallMsg] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncReport, setSyncReport] = useState<string | null>(null);

  const [includeMidi, setIncludeMidi] = useState(true);
  const [includeNativeMixChain, setIncludeNativeMixChain] = useState(true);
  const [selectedStems, setSelectedStems] = useState<StemLayerTarget[]>([
    'kick-sub',
    'bassline',
    'drums-perc',
    'lead-arp',
  ]);

  const toggleStem = (stem: StemLayerTarget) => {
    setSelectedStems((prev) =>
      prev.includes(stem) ? prev.filter((s) => s !== stem) : [...prev, stem]
    );
  };

  const handleCheckConnection = async () => {
    if (!window.electronAPI?.getAbletonStatus) return;
    setChecking(true);
    try {
      const res = await window.electronAPI.getAbletonStatus();
      setStatus(res);
    } finally {
      setChecking(false);
    }
  };

  const handleInstallScript = async () => {
    if (!window.electronAPI?.installAbletonScript) return;
    setInstalling(true);
    setInstallMsg(null);
    try {
      const res = await window.electronAPI.installAbletonScript();
      if (res.ok) {
        setInstallMsg(
          `Installato in: ${res.installedPaths.join(', ')}. Riavvia Ableton e seleziona "ProducerElectroAbleton" in Settings > Link, Tempo & MIDI.`
        );
      } else {
        setInstallMsg(`Errore installazione: ${res.error}`);
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleSyncToAbleton = async () => {
    if (!window.electronAPI?.syncAbletonProject) return;
    setSyncing(true);
    setSyncReport(null);
    try {
      const stemNames = selectedStems.map((s) => STEM_LAYER_SPECS[s].label);
      const res = await window.electronAPI.syncAbletonProject({
        config,
        includeMidi,
        includeNativeMixChain,
        stemNames,
      });
      if (res.ok) {
        setSyncReport(
          `Sincronizzato su Ableton @ ${config.bpm} BPM: ${res.tracksCreated} tracce create, ${res.clipsCreated} clip MIDI scritte, ${res.devicesLoaded} device nativi caricati.`
        );
        await handleCheckConnection();
      } else {
        setSyncReport(`Errore: ${res.error}`);
      }
    } finally {
      setSyncing(false);
    }
  };

  const activeMasterDevices: string[] = [];
  if (config.mixMastering.subMono.enabled) activeMasterDevices.push('Utility');
  if (config.mixMastering.spectralTilt.enabled) activeMasterDevices.push('EQ Eight');
  if (config.mixMastering.saturation.enabled) activeMasterDevices.push('Saturator');
  if (config.mixMastering.busCompression.enabled) activeMasterDevices.push('Glue Compressor');
  if (config.mixMastering.loudnessTarget.enabled || config.mixMastering.headroomCeiling.enabled) {
    activeMasterDevices.push('Limiter');
  }

  return (
    <section className="studio-rack rounded-2xl p-5 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2433] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30">
            <AudioLines className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
              Ableton Live Studio Bridge
            </h2>
            <p className="font-mono text-[10px] text-slate-400">
              SUNO STEMS + ABLETON MIDI PRODUCTION + NATIVE MIX &amp; MASTERING (TCP :9877)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleInstallScript}
            disabled={installing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D1017] hover:bg-[#141925] border border-[#1E2433] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            {installing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5 text-cyan-400" />}
            Installa Remote Script
          </button>

          <button
            type="button"
            onClick={handleCheckConnection}
            disabled={checking}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
          >
            {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Connetti Ableton
          </button>
        </div>
      </div>

      {installMsg && (
        <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/30 p-3 text-xs text-cyan-200">
          {installMsg}
        </div>
      )}

      {/* Connection Status */}
      <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              status?.connected ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-slate-600'
            }`}
          />
          <div>
            <p className="text-xs font-semibold text-slate-100">
              {status?.connected
                ? `Ableton Live Connesso · ${status.tempo} BPM · ${status.trackCount} Tracce`
                : 'Ableton Live non connesso'}
            </p>
            <p className="font-mono text-[10px] text-slate-400">
              {status?.connected
                ? `Master Chain: ${status.masterDevices?.length ? status.masterDevices.join(' → ') : '(vuoto)'}`
                : status?.error || 'Compatibile con ProducerElectroAbleton & ahujasid/ableton-mcp (porta 9877)'}
            </p>
          </div>
        </div>

        {status?.connected && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.electronAPI?.setAbletonPlayback(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-xs font-semibold text-emerald-200 cursor-pointer"
            >
              <Play className="h-3 w-3" /> Play
            </button>
            <button
              type="button"
              onClick={() => window.electronAPI?.setAbletonPlayback(false)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-400/40 px-2.5 py-1 text-xs font-semibold text-rose-200 cursor-pointer"
            >
              <Square className="h-3 w-3" /> Stop
            </button>
          </div>
        )}
      </div>

      {/* Suno Stems Selector */}
      <div className="rounded-xl bg-[#0B0E15] border border-[#1E2433] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              1. Stems da Suno → Tracce Audio Ableton
            </h3>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            Seleziona gli stem da creare in Ableton e clicca ⚡ per generare il prompt Suno isolato
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {STEM_TRACK_OPTIONS.map((stem) => {
            const active = selectedStems.includes(stem);
            const spec = STEM_LAYER_SPECS[stem];
            return (
              <div
                key={stem}
                className={`flex items-center justify-between rounded-xl border p-2.5 transition-all ${
                  active
                    ? 'bg-cyan-500/10 border-cyan-400/40'
                    : 'bg-[#08090C] border-[#1E2433]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleStem(stem)}
                  className="flex items-center gap-2 text-left cursor-pointer flex-1"
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-600'}`}
                  />
                  <span className="text-xs font-medium text-slate-200">{spec.label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectStemForSuno(stem)}
                  title={`Genera prompt Suno isolato per ${spec.label}`}
                  className="rounded-lg bg-[#121620] hover:bg-cyan-500/20 border border-[#1E2433] hover:border-cyan-400/40 px-2 py-1 font-mono text-[10px] text-cyan-300 cursor-pointer"
                >
                  ⚡ Suno
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ableton MIDI + Native Mix & Mastering */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#0B0E15] border border-[#1E2433] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Music className="h-4 w-4 text-amber-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                2. Produzione MIDI + Strumenti Ableton
              </h3>
            </div>
            <input
              type="checkbox"
              checked={includeMidi}
              onChange={(e) => setIncludeMidi(e.target.checked)}
              className="accent-amber-400 h-4 w-4 cursor-pointer"
            />
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Genera 4 tracce MIDI in tonalità <strong className="text-slate-200">{config.key}</strong> a{' '}
            <strong className="text-slate-200">{config.bpm} BPM</strong> ({config.groove}):{' '}
            <span className="font-mono text-amber-300">
              Drum Rack · Operator (Bass) · Wavetable (Pad) · Drift (Arp)
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-[#0B0E15] border border-[#1E2433] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-emerald-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                3. Mix &amp; Mastering Nativo Ableton
              </h3>
            </div>
            <input
              type="checkbox"
              checked={includeNativeMixChain}
              onChange={(e) => setIncludeNativeMixChain(e.target.checked)}
              className="accent-emerald-400 h-4 w-4 cursor-pointer"
            />
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Master Chain dai tuoi moduli attivi:{' '}
            <span className="font-mono text-emerald-300">
              {activeMasterDevices.length > 0 ? activeMasterDevices.join(' → ') : 'Nessun modulo attivo'}
            </span>
          </p>
        </div>
      </div>

      {/* Sync CTA */}
      <button
        type="button"
        onClick={handleSyncToAbleton}
        disabled={syncing}
        className="w-full rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 py-3.5 px-4 font-semibold text-sm text-slate-950 uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(16,185,129,0.3)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
      >
        {syncing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Costruzione Sessione Ableton in corso...</span>
          </>
        ) : (
          <>
            <Zap className="h-4 w-4" />
            <span>Costruisci Sessione, MIDI &amp; Mastering in Ableton Live</span>
          </>
        )}
      </button>

      {syncReport && (
        <div className="rounded-xl bg-[#08090C] border border-emerald-500/35 p-3 font-mono text-xs text-emerald-200 flex items-center gap-2">
          <Cpu className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{syncReport}</span>
        </div>
      )}
    </section>
  );
};
