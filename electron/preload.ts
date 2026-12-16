import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  getAppVersion: () => Promise<string>;
  exportFile: (payload: {
    defaultName: string;
    content: string;
    filters?: { name: string; extensions: string[] }[];
  }) => Promise<{ saved: boolean; filePath?: string }>;
  windowMinimize: () => Promise<void>;
  windowMaximize: () => Promise<boolean>;
  windowClose: () => Promise<void>;
  windowIsMaximized: () => Promise<boolean>;
  reloadApp: () => Promise<{ ok: boolean }>;
  getOllamaStatus: () => Promise<unknown>;
  startOllama: () => Promise<unknown>;
  listModels: () => Promise<unknown>;
  pullModel: (modelName: string) => Promise<unknown>;
  createProModel: (payload: { baseModel: string; goldExamples: unknown[] }) => Promise<unknown>;
  installProducerAiProFromRelease: () => Promise<{
    ok: boolean;
    modelName?: string;
    alreadyInstalled?: boolean;
    error?: string;
  }>;
  onProInstallProgress: (
    listener: (data: { pct: number; message: string }) => void
  ) => () => void;
  generatePrompt: (payload: unknown) => Promise<unknown>;
  generateSparks: (config: unknown) => Promise<unknown>;
  generateLyricSparks: (config: unknown) => Promise<unknown>;
  suggestInstruments: (config: unknown) => Promise<unknown>;
  translateSonicDna: (payload: { query: string; config: unknown }) => Promise<unknown>;
  openSunoBridge: (payload: unknown) => Promise<{ opened: boolean; url: string }>;
  getAbletonStatus: () => Promise<unknown>;
  syncAbletonProject: (payload: unknown) => Promise<unknown>;
  installAbletonScript: () => Promise<unknown>;
  setAbletonPlayback: (playing: boolean) => Promise<unknown>;
  executeAbletonChatPlan: (payload: unknown) => Promise<unknown>;
  importAceStepWavToAbleton: (payload: unknown) => Promise<unknown>;
  chatWithProducer: (payload: unknown) => Promise<unknown>;
  speakNeuralVoice: (payload: { text: string; voice?: string }) => Promise<unknown>;
  getAceStepStatus: () => Promise<unknown>;
  startAceStep: () => Promise<unknown>;
  stopAceStep: () => Promise<unknown>;
  cancelAceStepJob: () => Promise<{ ok: boolean }>;
  generateAceStepAudio: (payload: unknown) => Promise<unknown>;
  downloadAceStepModels: (bundle: string) => Promise<unknown>;
  setupAceStepEngine: () => Promise<unknown>;
  installAllAceStep: (includeBase?: boolean) => Promise<unknown>;
  getAceFlashStatus: () => Promise<unknown>;
  installAceFlash: () => Promise<unknown>;
  startAceFlash: () => Promise<unknown>;
  stopAceFlash: () => Promise<unknown>;
  cancelAceFlashJob: () => Promise<{ ok: boolean }>;
  generateAceFlashAudio: (payload: unknown) => Promise<unknown>;
  pickAceStepAudio: () => Promise<{ canceled: boolean; filePath?: string }>;
  pickAceStepOutputDir: () => Promise<{ canceled: boolean; dirPath?: string }>;
  openAceStepOutputDir: (filePath?: string) => Promise<{ ok: boolean; dir?: string }>;
  saveAceStepWavAs: (sourcePath: string) => Promise<{ saved: boolean; filePath?: string }>;
  onAceStepProgress: (
    listener: (ev: {
      scope: string;
      pct: number;
      message: string;
      stepLabel?: string;
      completed?: boolean;
      downloadedMb?: number;
      totalMb?: number;
    }) => void
  ) => () => void;
  getAceStepTrainerStatus: () => Promise<unknown>;
  pickAceStepTrainingFiles: () => Promise<{ canceled: boolean; filePaths: string[] }>;
  pickAceStepTrainingFolder: () => Promise<{ canceled: boolean; dirPath?: string }>;
  analyzeAceStepDatasetTracks: (payload: unknown) => Promise<unknown>;
  exportAceStepDatasetOnly: (payload: unknown) => Promise<unknown>;
  startAceStepTraining: (payload: unknown) => Promise<unknown>;
  cancelAceStepTraining: () => Promise<{ ok: boolean }>;
  openAceStepTrainerDir: (kind: 'datasets' | 'adapters' | 'runs') => Promise<{ ok: boolean; dir: string }>;
  onAceStepTrainerProgress: (
    listener: (ev: { stage: string; progress: number; message: string; logLine?: string }) => void
  ) => () => void;
  getCoverArtStatus: () => Promise<unknown>;
  setupCoverArtLocal: () => Promise<unknown>;
  generateCoverArt: (payload: unknown) => Promise<unknown>;
  saveCoverArtAs: (sourcePath: string) => Promise<{ saved: boolean; filePath?: string }>;
  openCoverArtDir: () => Promise<{ ok: boolean; dir: string }>;
  onCoverArtProgress: (
    listener: (ev: { scope: string; pct: number; message: string; completed?: boolean }) => void
  ) => () => void;
}

const api: ElectronAPI = {
  getAppVersion: () => ipcRenderer.invoke('app:get-version'),
  exportFile: (payload) => ipcRenderer.invoke('app:export-file', payload),
  windowMinimize: () => ipcRenderer.invoke('window:minimize'),
  windowMaximize: () => ipcRenderer.invoke('window:maximize'),
  windowClose: () => ipcRenderer.invoke('window:close'),
  windowIsMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  reloadApp: () => ipcRenderer.invoke('app:reload'),
  getOllamaStatus: () => ipcRenderer.invoke('ollama:status'),
  startOllama: () => ipcRenderer.invoke('ollama:start'),
  listModels: () => ipcRenderer.invoke('ollama:models'),
  pullModel: (modelName) => ipcRenderer.invoke('ollama:pull', modelName),
  createProModel: (payload) => ipcRenderer.invoke('ollama:create-pro', payload),
  installProducerAiProFromRelease: () => ipcRenderer.invoke('ollama:install-pro-release'),
  onProInstallProgress: (listener) => {
    const handler = (_event: unknown, data: { pct: number; message: string }) => listener(data);
    ipcRenderer.on('ollama:pro-install-progress', handler);
    return () => ipcRenderer.removeListener('ollama:pro-install-progress', handler);
  },
  generatePrompt: (payload) => ipcRenderer.invoke('ollama:generate', payload),
  generateSparks: (config) => ipcRenderer.invoke('ollama:sparks', config),
  generateLyricSparks: (config) => ipcRenderer.invoke('ollama:lyric-sparks', config),
  suggestInstruments: (config) => ipcRenderer.invoke('ollama:suggest-instruments', config),
  translateSonicDna: (payload) => ipcRenderer.invoke('ollama:sonic-dna', payload),
  openSunoBridge: (payload) => ipcRenderer.invoke('suno:open-bridge', payload),
  getAbletonStatus: () => ipcRenderer.invoke('ableton:status'),
  syncAbletonProject: (payload) => ipcRenderer.invoke('ableton:sync', payload),
  installAbletonScript: () => ipcRenderer.invoke('ableton:install-script'),
  setAbletonPlayback: (playing) => ipcRenderer.invoke('ableton:play', playing),
  executeAbletonChatPlan: (payload) => ipcRenderer.invoke('ableton:execute-chat', payload),
  importAceStepWavToAbleton: (payload) => ipcRenderer.invoke('ableton:import-wav', payload),
  chatWithProducer: (payload) => ipcRenderer.invoke('ollama:chat', payload),
  speakNeuralVoice: (payload) => ipcRenderer.invoke('tts:speak', payload),
  getAceStepStatus: () => ipcRenderer.invoke('acestep:status'),
  startAceStep: () => ipcRenderer.invoke('acestep:start'),
  stopAceStep: () => ipcRenderer.invoke('acestep:stop'),
  cancelAceStepJob: () => ipcRenderer.invoke('acestep:cancel'),
  generateAceStepAudio: (payload) => ipcRenderer.invoke('acestep:generate', payload),
  downloadAceStepModels: (bundle) => ipcRenderer.invoke('acestep:download-models', bundle),
  setupAceStepEngine: () => ipcRenderer.invoke('acestep:setup-engine'),
  installAllAceStep: (includeBase) => ipcRenderer.invoke('acestep:install-all', includeBase),
  getAceFlashStatus: () => ipcRenderer.invoke('aceflash:status'),
  installAceFlash: () => ipcRenderer.invoke('aceflash:install'),
  startAceFlash: () => ipcRenderer.invoke('aceflash:start'),
  stopAceFlash: () => ipcRenderer.invoke('aceflash:stop'),
  cancelAceFlashJob: () => ipcRenderer.invoke('aceflash:cancel'),
  generateAceFlashAudio: (payload) => ipcRenderer.invoke('aceflash:generate', payload),
  pickAceStepAudio: () => ipcRenderer.invoke('acestep:pick-audio'),
  pickAceStepOutputDir: () => ipcRenderer.invoke('acestep:pick-output-dir'),
  openAceStepOutputDir: (filePath) => ipcRenderer.invoke('acestep:open-output-dir', filePath),
  saveAceStepWavAs: (sourcePath) => ipcRenderer.invoke('acestep:save-wav-as', sourcePath),
  onAceStepProgress: (listener) => {
    const handler = (
      _event: unknown,
      ev: {
        scope: string;
        pct: number;
        message: string;
        stepLabel?: string;
        completed?: boolean;
        downloadedMb?: number;
        totalMb?: number;
      }
    ) => listener(ev);
    ipcRenderer.on('acestep:progress', handler);
    return () => ipcRenderer.removeListener('acestep:progress', handler);
  },
  getAceStepTrainerStatus: () => ipcRenderer.invoke('acestep-trainer:status'),
  pickAceStepTrainingFiles: () => ipcRenderer.invoke('acestep-trainer:pick-files'),
  pickAceStepTrainingFolder: () => ipcRenderer.invoke('acestep-trainer:pick-folder'),
  analyzeAceStepDatasetTracks: (payload) => ipcRenderer.invoke('acestep-trainer:analyze-tracks', payload),
  exportAceStepDatasetOnly: (payload) => ipcRenderer.invoke('acestep-trainer:export-dataset', payload),
  startAceStepTraining: (payload) => ipcRenderer.invoke('acestep-trainer:start-train', payload),
  cancelAceStepTraining: () => ipcRenderer.invoke('acestep-trainer:cancel'),
  openAceStepTrainerDir: (kind) => ipcRenderer.invoke('acestep-trainer:open-dir', kind),
  onAceStepTrainerProgress: (listener) => {
    const handler = (
      _event: unknown,
      ev: { stage: string; progress: number; message: string; logLine?: string }
    ) => listener(ev);
    ipcRenderer.on('acestep-trainer:progress', handler);
    return () => ipcRenderer.removeListener('acestep-trainer:progress', handler);
  },
  getCoverArtStatus: () => ipcRenderer.invoke('cover:status'),
  setupCoverArtLocal: () => ipcRenderer.invoke('cover:setup-local'),
  generateCoverArt: (payload) => ipcRenderer.invoke('cover:generate', payload),
  saveCoverArtAs: (sourcePath) => ipcRenderer.invoke('cover:save-as', sourcePath),
  openCoverArtDir: () => ipcRenderer.invoke('cover:open-dir'),
  onCoverArtProgress: (listener) => {
    const handler = (
      _event: unknown,
      ev: { scope: string; pct: number; message: string; completed?: boolean }
    ) => listener(ev);
    ipcRenderer.on('cover:progress', handler);
    return () => ipcRenderer.removeListener('cover:progress', handler);
  },
};

contextBridge.exposeInMainWorld('electronAPI', api);
