import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Disc3, Layers, Music2, Sliders, Sparkles } from 'lucide-react';
import { StudioTitlebar } from './components/StudioTitlebar.tsx';
import { StudioHeader } from './components/StudioHeader.tsx';
import { OllamaModal } from './components/OllamaModal.tsx';
import { GenreRack } from './components/GenreRack.tsx';
import { InstrumentBrowser } from './components/InstrumentBrowser.tsx';
import { MixMasteringRack } from './components/MixMasteringRack.tsx';
import { ArrangementVocalRack } from './components/ArrangementVocalRack.tsx';
import { AbletonBridgeRack } from './components/AbletonBridgeRack.tsx';
import { ProducerChatPanel } from './components/ProducerChatPanel.tsx';
import { OutputConsole } from './components/OutputConsole.tsx';
import { HistoryDrawer } from './components/HistoryDrawer.tsx';
import { ABCompareModal } from './components/ABCompareModal.tsx';
import { GENRE_DATABASE } from './data/genres.ts';
import { WORLD_INSTRUMENTS } from './data/instruments.ts';
import { DEFAULT_MIX_STATE } from './data/mixMastering.ts';
import { type ProducerPreset } from './data/presets.ts';
import { type ProducerDnaSignature } from './data/producerDnaDatabase.ts';
import { buildDeterministicPrompt } from './utils/producerBrain.ts';
import { analyzePromptQuality } from './utils/complexityAnalyzer.ts';
import {
  loadABSlots,
  loadHistory,
  saveABSlots,
  saveHistory,
  type ABSlotsTuple,
} from './utils/storage.ts';
import {
  exportQLoRADatasetJsonl,
  findRelevantGoldExamples,
  loadLearnedExamples,
  promoteToLearnedExample,
  removeLearnedByStylePrompt,
  saveLearnedExamples,
} from './utils/learningEngine.ts';
import {
  fetchCommunityGold,
  loadCommunityEndpoint,
  loadCommunityOptIn,
  saveCommunityOptIn,
  submitGoldToCommunity,
} from './utils/communitySync.ts';
import type {
  FeedbackVote,
  GeneratedPromptResult,
  HistoryEntry,
  LearnedExample,
  MainGenre,
  OllamaStatus,
  ProducerConfig,
  SelectedInstrument,
  SubGenre,
} from './types/producer.ts';

type RackTab = 'genre' | 'instruments' | 'mix' | 'arrangement' | 'ableton';

function instrumentsFromIds(ids: string[]): SelectedInstrument[] {
  const map = new Map(WORLD_INSTRUMENTS.map((i) => [i.id, i]));
  const result: SelectedInstrument[] = [];
  for (const id of ids) {
    const found = map.get(id);
    if (found) {
      result.push({
        id: found.id,
        name: found.name,
        promptTag: found.promptTag,
        role: found.defaultRole,
      });
    }
  }
  return result;
}

function createInitialConfig(): ProducerConfig {
  const initialSub: SubGenre = 'Peak-Time / Driving Techno';
  const spec = GENRE_DATABASE[initialSub];
  return {
    targetPlatform: 'suno',
    sunoMaxChars: 1000,
    generationMode: 'ollama',
    ollamaModel: 'llama3.1:8b',
    mainGenre: spec.mainGenre,
    subGenre: initialSub,
    blend: {
      enabled: false,
      secondarySubGenre: 'Dub Techno',
      ratio: 70,
    },
    bpm: spec.bpmRange.recommended,
    key: spec.defaultKey,
    energy: 'Peak',
    groove: spec.defaultGroove,
    trackLength: 'club',
    moods: [...spec.suggestedMoods.slice(0, 3)],
    concept: '4AM Berlin warehouse pressure, hypnotic strobe atmosphere',
    selectedInstruments: instrumentsFromIds(spec.suggestedInstruments),
    mixMastering: structuredClone(DEFAULT_MIX_STATE),
    arrangement: [
      { id: 'intro', label: 'Intro', enabled: true, energy: 4 },
      { id: 'buildup', label: 'Build-up', enabled: true, energy: 7 },
      { id: 'drop1', label: 'Drop 1', enabled: true, energy: 10 },
      { id: 'breakdown', label: 'Breakdown', enabled: true, energy: 5 },
      { id: 'buildup2', label: 'Build-up 2', enabled: true, energy: 8 },
      { id: 'drop2', label: 'Drop 2', enabled: true, energy: 10 },
      { id: 'outro', label: 'Outro', enabled: true, energy: 4 },
    ],
    vocalMode: 'instrumental',
    vocalStyle: 'Hypnotic whisper',
    choirMode: 'none',
    primaryLanguage: 'English',
    secondaryLanguage: 'None',
    vocalChops: 'none',
    vocalFx: [],
    instrumentFx: ['Filter Sweep / LFO', 'Acid Resonance'],
    customLyrics: '',
    excludeStyles: '',
    sunoSettings: {
      vocalGender: 'auto',
      durationSec: null,
      maxMode: true,
      weirdness: 25,
      styleInfluence: 70,
      variety: 15,
      personalize: false,
    },
  };
}

const GENRE_AMBIENT_GLOW: Record<MainGenre, string> = {
  House: 'from-amber-500/10 via-transparent to-transparent',
  Techno: 'from-cyan-500/10 via-transparent to-transparent',
  Dub: 'from-emerald-500/10 via-transparent to-transparent',
  Trance: 'from-indigo-500/12 via-fuchsia-500/5 to-transparent',
  Fusion: 'from-sky-500/10 via-transparent to-transparent',
};

export default function App() {
  const [config, setConfig] = useState<ProducerConfig>(() => createInitialConfig());
  const [activeTab, setActiveTab] = useState<RackTab>('genre');
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [isOllamaModalOpen, setIsOllamaModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isABOpen, setIsABOpen] = useState(false);

  const [result, setResult] = useState<GeneratedPromptResult | null>(() =>
    buildDeterministicPrompt(createInitialConfig())
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [abSlots, setAbSlots] = useState<ABSlotsTuple>(() => loadABSlots());
  const [learnedExamples, setLearnedExamples] = useState<LearnedExample[]>(() =>
    loadLearnedExamples()
  );
  const [currentVote, setCurrentVote] = useState<FeedbackVote>(null);
  const [cloudShareState, setCloudShareState] = useState<'idle' | 'uploading' | 'shared' | 'error'>('idle');
  const [cloudShareError, setCloudShareError] = useState<string | null>(null);
  const [communityOptIn, setCommunityOptIn] = useState<boolean>(() =>
    loadCommunityOptIn()
  );
  const [communityEndpoint] = useState<string>(() =>
    loadCommunityEndpoint()
  );
  const [tapFlash, setTapFlash] = useState(false);
  const tapTimesRef = useRef<number[]>([]);

  const quality = useMemo(
    () => (result ? analyzePromptQuality(config, result) : null),
    [config, result]
  );

  const refreshOllamaStatus = useCallback(async () => {
    try {
      if (window.electronAPI?.getOllamaStatus) {
        const status = (await window.electronAPI.getOllamaStatus()) as OllamaStatus;
        setOllamaStatus(status);
        if (status.running && status.models.length > 0) {
          setConfig((prev) => {
            const exists = status.models.some((m) => m.name === prev.ollamaModel);
            if (exists) return prev;
            const preferred =
              status.models.find((m) =>
                m.name.toLowerCase().startsWith('producer-ai-pro')
              ) ??
              status.models.find((m) =>
                m.name.toLowerCase().startsWith('producer-pro')
              ) ??
              status.models.find((m) =>
                m.name.toLowerCase().startsWith('producer-ai')
              );
            return {
              ...prev,
              ollamaModel: preferred ? preferred.name : status.models[0].name,
            };
          });
        }
      }
    } catch {
      // Ignore if running outside Electron
    }
  }, []);

  useEffect(() => {
    refreshOllamaStatus();
  }, [refreshOllamaStatus]);

  const handleChangeConfig = useCallback((patch: Partial<ProducerConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectSubGenre = useCallback((sub: SubGenre) => {
    const spec = GENRE_DATABASE[sub];
    setConfig((prev) => ({
      ...prev,
      mainGenre: spec.mainGenre,
      subGenre: sub,
      bpm: spec.bpmRange.recommended,
      key: spec.defaultKey,
      groove: spec.defaultGroove,
      moods: [...spec.suggestedMoods.slice(0, 3)],
      selectedInstruments: instrumentsFromIds(spec.suggestedInstruments),
    }));
  }, []);

  const handleApplyPreset = useCallback((preset: ProducerPreset) => {
    const spec = GENRE_DATABASE[preset.subGenre];
    setConfig((prev) => ({
      ...prev,
      mainGenre: spec.mainGenre,
      subGenre: preset.subGenre,
      bpm: preset.bpm,
      key: preset.key,
      energy: preset.energy,
      groove: preset.groove,
      moods: [...preset.moods],
      concept: preset.concept,
      selectedInstruments: instrumentsFromIds(preset.instrumentIds),
      mixMastering: {
        ...prev.mixMastering,
        ...preset.mixOverrides,
      },
      vocalMode: preset.vocalMode,
      blend: { ...prev.blend, enabled: false },
    }));
  }, []);

  const handleApplySonicDna = useCallback((dna: ProducerDnaSignature) => {
    const spec = GENRE_DATABASE[dna.subGenre];
    setConfig((prev) => ({
      ...prev,
      mainGenre: spec.mainGenre,
      subGenre: dna.subGenre,
      blend: dna.blend
        ? {
            enabled: true,
            secondarySubGenre: dna.blend.secondarySubGenre,
            ratio: dna.blend.ratio,
          }
        : { ...prev.blend, enabled: false },
      bpm: dna.bpm,
      key: dna.key,
      groove: dna.groove,
      energy: dna.energy,
      moods: [...dna.moods],
      selectedInstruments: instrumentsFromIds(dna.instrumentIds),
      mixMastering: {
        ...prev.mixMastering,
        ...dna.mixOverrides,
      },
      vocalMode: dna.vocalMode,
      concept: dna.sonicConcept,
    }));
  }, []);

  const handleStartOllama = useCallback(async () => {
    if (!window.electronAPI?.startOllama) return;
    const status = (await window.electronAPI.startOllama()) as OllamaStatus;
    setOllamaStatus(status);
  }, []);

  const handlePullModel = useCallback(
    async (modelName: string) => {
      if (!window.electronAPI?.pullModel) {
        return { ok: false, error: 'Disponibile solo in modalità desktop Electron.' };
      }
      const res = (await window.electronAPI.pullModel(modelName)) as {
        ok: boolean;
        error?: string;
      };
      if (res.ok) {
        await refreshOllamaStatus();
      }
      return res;
    },
    [refreshOllamaStatus]
  );

  const handleCreateProModel = useCallback(async () => {
    if (!window.electronAPI?.createProModel) {
      return { ok: false, error: 'Disponibile solo in modalità desktop Electron.' };
    }
    const base =
      ollamaStatus?.models.find((m) => m.name.toLowerCase().startsWith('producer-ai'))
        ?.name ?? config.ollamaModel;
    const goldPool = findRelevantGoldExamples(config, learnedExamples, 6);
    const res = await window.electronAPI.createProModel({
      baseModel: base,
      goldExamples: goldPool,
    });
    if (res.ok) {
      await refreshOllamaStatus();
      setConfig((prev) => ({
        ...prev,
        ollamaModel: res.modelName || 'producer-pro:latest',
      }));
    }
    return res;
  }, [config, learnedExamples, ollamaStatus, refreshOllamaStatus]);

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setCurrentVote(null);
    setCloudShareState('idle');
    setCloudShareError(null);
    try {
      let nextResult: GeneratedPromptResult;
      if (
        config.generationMode === 'ollama' &&
        window.electronAPI?.generatePrompt
      ) {
        const relevantGold = findRelevantGoldExamples(config, learnedExamples, 2);
        nextResult = (await window.electronAPI.generatePrompt({
          config,
          goldExamples: relevantGold,
        })) as GeneratedPromptResult;
      } else {
        nextResult = buildDeterministicPrompt(config);
      }

      setResult(nextResult);
      const q = analyzePromptQuality(config, nextResult);
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: config.blend.enabled
          ? `${config.subGenre} × ${config.blend.secondarySubGenre}`
          : config.subGenre,
        config: structuredClone(config),
        result: nextResult,
        quality: q,
        starred: false,
        createdAt: new Date().toISOString(),
      };
      setHistory((prev) => {
        const updated = [entry, ...prev].slice(0, 60);
        saveHistory(updated);
        return updated;
      });
    } finally {
      setIsGenerating(false);
    }
  }, [config]);

  const handleAddToAB = useCallback(
    (entry: { label: string; result: GeneratedPromptResult }) => {
      setAbSlots((prev) => {
        const next: ABSlotsTuple = !prev[0]
          ? [{ label: entry.label, result: entry.result, savedAt: new Date().toISOString() }, prev[1]]
          : !prev[1]
            ? [prev[0], { label: entry.label, result: entry.result, savedAt: new Date().toISOString() }]
            : [prev[1], { label: entry.label, result: entry.result, savedAt: new Date().toISOString() }];
        saveABSlots(next);
        return next;
      });
      setIsABOpen(true);
    },
    []
  );

  const handleVote = useCallback(
    async (vote: 'up' | 'down') => {
      if (!result) return;
      setCurrentVote(vote);
      if (vote === 'up') {
        setLearnedExamples((prev) => promoteToLearnedExample(config, result, prev));
        if (communityOptIn && communityEndpoint.trim()) {
          setCloudShareState('uploading');
          setCloudShareError(null);
          const score = quality?.overallScore ?? 85;
          const res = await submitGoldToCommunity(communityEndpoint, config, result, score);
          if (res.ok) {
            setCloudShareState('shared');
          } else {
            setCloudShareState('error');
            setCloudShareError(res.error || 'Errore invio Cloud');
          }
        }
      } else {
        setCloudShareState('idle');
        setCloudShareError(null);
        setLearnedExamples((prev) =>
          removeLearnedByStylePrompt(result.stylePrompt, prev)
        );
      }
    },
    [communityEndpoint, communityOptIn, config, quality, result]
  );

  const handleSyncCommunity = useCallback(async () => {
    const res = await fetchCommunityGold(communityEndpoint, config.subGenre);
    if (!res.ok) return { ok: false, added: 0, error: res.error };

    let addedCount = 0;
    setLearnedExamples((prev) => {
      const existingSet = new Set(prev.map((e) => e.stylePrompt.trim().toLowerCase()));
      const fresh = res.items.filter(
        (item) => !existingSet.has(item.stylePrompt.trim().toLowerCase())
      );
      addedCount = fresh.length;
      if (fresh.length === 0) return prev;
      const merged = [...prev, ...fresh].slice(0, 200);
      saveLearnedExamples(merged);
      return merged;
    });
    return { ok: true, added: addedCount };
  }, [communityEndpoint, config.subGenre]);

  const handleExportDataset = useCallback(async () => {
    const jsonl = exportQLoRADatasetJsonl(learnedExamples);
    const defaultName = `producer-electro-qlora-${new Date().toISOString().slice(0, 10)}.jsonl`;
    if (window.electronAPI?.exportFile) {
      await window.electronAPI.exportFile({
        defaultName,
        content: jsonl,
        filters: [{ name: 'JSONL Dataset', extensions: ['jsonl'] }],
      });
      return;
    }
    const blob = new Blob([jsonl], { type: 'application/jsonl' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultName;
    a.click();
    URL.revokeObjectURL(url);
  }, [learnedExamples]);

  const abCount = (abSlots[0] ? 1 : 0) + (abSlots[1] ? 1 : 0);

  // Global DAW Keyboard Shortcuts: Ctrl+G (Generate), Ctrl+1..4 (Switch Rack), Space (Tap Tempo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (!isGenerating) handleGenerate();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const map: Record<string, RackTab> = {
          '1': 'genre',
          '2': 'instruments',
          '3': 'mix',
          '4': 'arrangement',
        };
        setActiveTab(map[e.key]);
        return;
      }

      if (
        e.code === 'Space' &&
        !isEditingText &&
        !isOllamaModalOpen &&
        !isHistoryOpen &&
        !isABOpen &&
        target?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        const now = performance.now();
        const recent = tapTimesRef.current.filter((t) => now - t < 2200);
        recent.push(now);
        tapTimesRef.current = recent;

        setTapFlash(true);
        setTimeout(() => setTapFlash(false), 180);

        if (recent.length >= 2) {
          const diffs = recent.slice(1).map((t, i) => t - recent[i]);
          const avgMs = diffs.reduce((a, b) => a + b, 0) / diffs.length;
          const bpm = Math.max(60, Math.min(200, Math.round(60000 / avgMs)));
          setConfig((prev) => ({ ...prev, bpm }));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGenerate, isABOpen, isGenerating, isHistoryOpen, isOllamaModalOpen]);

  const tabs: Array<{ id: RackTab; label: string; icon: typeof Disc3; badge?: string | number }> = [
    { id: 'genre', label: '1. Genre & Vibe', icon: Disc3, badge: `${config.bpm} BPM` },
    {
      id: 'instruments',
      label: '2. World Instruments',
      icon: Music2,
      badge: config.selectedInstruments.length,
    },
    {
      id: 'mix',
      label: '3. Mix & Mastering',
      icon: Sliders,
      badge: `${Object.values(config.mixMastering).filter((m) => m.enabled).length}/15`,
    },
    {
      id: 'arrangement',
      label: '4. Arrangement & Vocals',
      icon: Layers,
      badge: config.vocalMode === 'instrumental' ? 'Inst' : 'Vocal',
    },
    {
      id: 'ableton',
      label: '5. Ableton Live',
      icon: AudioLines,
      badge: 'DAW',
    },
  ];

  return (
    <div className="min-h-screen bg-[#08090C] text-slate-100 studio-grid-bg relative flex flex-col">
      <div
        className={`pointer-events-none fixed inset-0 bg-gradient-to-b ${GENRE_AMBIENT_GLOW[config.mainGenre]} transition-all duration-700`}
      />

      <StudioTitlebar bpm={config.bpm} tapFlash={tapFlash} />

      <StudioHeader
        config={config}
        onChangeConfig={handleChangeConfig}
        ollamaStatus={ollamaStatus}
        onOpenOllamaModal={() => setIsOllamaModalOpen(true)}
        onApplyPreset={handleApplyPreset}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={history.length}
        onOpenAB={() => setIsABOpen(true)}
        abCount={abCount}
      />

      <main className="relative z-10 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.42fr)_minmax(390px,1fr)] gap-5 items-start">
          {/* Left/Center Studio Rack */}
          <div className="space-y-4">
            {/* Producer AI Command Chat (always visible on first page) */}
            <ProducerChatPanel
              config={config}
              onApplyRackPatch={(patch) => {
                const next = { ...config, ...patch };
                setConfig(next);
                return next;
              }}
              onTriggerGenerate={(overrideCfg) => {
                const target = overrideCfg ?? config;
                setResult(buildDeterministicPrompt(target));
              }}
            />

            {/* Hardware Rack Navigation Tabs */}
            <div className="studio-rack rounded-xl p-1.5 flex flex-wrap gap-1.5">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`flex-1 min-w-[155px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-slate-800/90 text-white border border-cyan-500/40 shadow-[0_0_18px_-4px_rgba(6,182,212,0.35)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                      <span className="truncate">{t.label}</span>
                    </span>
                    {t.badge !== undefined && (
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {t.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Studio Module */}
            {activeTab === 'genre' && (
              <GenreRack
                config={config}
                onChangeConfig={handleChangeConfig}
                onSelectSubGenre={handleSelectSubGenre}
                onApplySonicDna={handleApplySonicDna}
                learnedExamples={learnedExamples}
              />
            )}

            {activeTab === 'instruments' && (
              <InstrumentBrowser
                config={config}
                onChangeInstruments={(list) =>
                  handleChangeConfig({ selectedInstruments: list })
                }
              />
            )}

            {activeTab === 'mix' && (
              <MixMasteringRack
                mix={config.mixMastering}
                onChange={(next) => handleChangeConfig({ mixMastering: next })}
                config={config}
              />
            )}

            {activeTab === 'arrangement' && (
              <ArrangementVocalRack
                config={config}
                onChangeConfig={handleChangeConfig}
                learnedExamples={learnedExamples}
              />
            )}

            {activeTab === 'ableton' && (
              <AbletonBridgeRack
                config={config}
                onSelectStemForSuno={(stem) => {
                  const nextCfg = { ...config, stemTarget: stem };
                  setConfig(nextCfg);
                  setResult(buildDeterministicPrompt(nextCfg));
                }}
              />
            )}
          </div>

          {/* Right Sticky Output Console */}
          <div className="lg:sticky lg:top-[112px]">
            <OutputConsole
              config={config}
              result={result}
              quality={quality}
              isGenerating={isGenerating}
              onGenerate={handleGenerate}
              onAddToAB={handleAddToAB}
              currentVote={currentVote}
              onVote={handleVote}
              learnedCount={learnedExamples.length}
              onExportDataset={handleExportDataset}
              communityOptIn={communityOptIn}
              onToggleCommunityOptIn={(enabled) => {
                setCommunityOptIn(enabled);
                saveCommunityOptIn(enabled);
              }}
              communityEndpoint={communityEndpoint}
              onSyncCommunity={handleSyncCommunity}
              cloudShareState={cloudShareState}
              cloudShareError={cloudShareError}
              onChangeStemTarget={(stemTarget) => handleChangeConfig({ stemTarget })}
            />
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-[#1E2433] bg-[#08090C]/90 px-6 py-2.5 text-[11px] text-slate-500 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Producer Electro Studio — 100% Local Offline Architecture (Suno AI &amp; Udio)
        </span>
        <span className="font-mono">
          {config.subGenre} · {config.bpm} BPM · {config.targetPlatform.toUpperCase()}
        </span>
      </footer>

      <OllamaModal
        isOpen={isOllamaModalOpen}
        onClose={() => setIsOllamaModalOpen(false)}
        status={ollamaStatus}
        selectedModel={config.ollamaModel}
        onSelectModel={(m) => handleChangeConfig({ ollamaModel: m })}
        onRefreshStatus={refreshOllamaStatus}
        onStartOllama={handleStartOllama}
        onPullModel={handlePullModel}
        onCreateProModel={handleCreateProModel}
        learnedCount={learnedExamples.length}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        entries={history}
        onClose={() => setIsHistoryOpen(false)}
        onLoadEntry={(entry) => {
          setConfig(structuredClone(entry.config));
          setResult(entry.result);
          setIsHistoryOpen(false);
        }}
        onToggleStar={(id) => {
          setHistory((prev) => {
            const next = prev.map((e) => (e.id === id ? { ...e, starred: !e.starred } : e));
            saveHistory(next);
            return next;
          });
        }}
        onDeleteEntry={(id) => {
          setHistory((prev) => {
            const next = prev.filter((e) => e.id !== id);
            saveHistory(next);
            return next;
          });
        }}
        onClearAll={() => {
          setHistory([]);
          saveHistory([]);
        }}
      />

      <ABCompareModal
        isOpen={isABOpen}
        slots={abSlots}
        onClose={() => setIsABOpen(false)}
        onClearSlot={(idx) => {
          setAbSlots((prev) => {
            const next: ABSlotsTuple = idx === 0 ? [null, prev[1]] : [prev[0], null];
            saveABSlots(next);
            return next;
          });
        }}
        onClearAll={() => {
          setAbSlots([null, null]);
          saveABSlots([null, null]);
        }}
      />
    </div>
  );
}
