/// <reference types="vite/client" />

import type { ProducerDnaSignature } from './data/producerDnaDatabase.ts';
import type {
  AceFlashGeneratePayload,
  AceFlashStatus,
  AceStepDatasetSummary,
  AceStepGeneratePayload,
  AceStepGenerateResult,
  AceStepProgressEvent,
  AceStepStatus,
  AceStepTrainPayload,
  AceStepTrainResult,
  AceStepTrainerProgressEvent,
  AceStepTrainerStatus,
  WavTrackAnalysis,
} from './types/acestep.ts';
import type {
  CoverArtGeneratePayload,
  CoverArtGenerateResult,
  CoverArtLocalStatus,
  CoverArtProgressEvent,
} from './types/coverArt.ts';
import type {
  ConceptSparkOption,
  GeneratedPromptResult,
  LearnedExample,
  LyricSparkOption,
  OllamaModelInfo,
  OllamaStatus,
  ProducerConfig,
  SelectedInstrument,
} from './types/producer.ts';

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
  getOllamaStatus: () => Promise<OllamaStatus>;
  startOllama: () => Promise<OllamaStatus>;
  listModels: () => Promise<OllamaModelInfo[]>;
  pullModel: (modelName: string) => Promise<{ ok: boolean; error?: string }>;
  createProModel: (payload: {
    baseModel: string;
    goldExamples: LearnedExample[];
  }) => Promise<{ ok: boolean; modelName?: string; error?: string }>;
  installProducerAiProFromRelease: () => Promise<{
    ok: boolean;
    modelName?: string;
    alreadyInstalled?: boolean;
    error?: string;
  }>;
  onProInstallProgress: (
    listener: (data: { pct: number; message: string }) => void
  ) => () => void;
  generatePrompt: (
    payload:
      | ProducerConfig
      | { config: ProducerConfig; goldExamples?: LearnedExample[] }
  ) => Promise<GeneratedPromptResult>;
  generateSparks: (
    payload:
      | ProducerConfig
      | { config: ProducerConfig; goldExamples?: LearnedExample[]; avoidConcepts?: string[] }
  ) => Promise<ConceptSparkOption[]>;
  generateLyricSparks: (
    payload:
      | ProducerConfig
      | { config: ProducerConfig; goldExamples?: LearnedExample[] }
  ) => Promise<LyricSparkOption[]>;
  suggestInstruments: (config: ProducerConfig) => Promise<SelectedInstrument[]>;
  translateSonicDna: (payload: {
    query: string;
    config: ProducerConfig;
  }) => Promise<ProducerDnaSignature>;
  openSunoBridge: (payload: {
    trackTitle: string;
    stylePrompt: string;
    arrangementAndLyrics: string;
    excludePrompt: string;
    isInstrumental: boolean;
    sunoSettings: NonNullable<ProducerConfig['sunoSettings']>;
  }) => Promise<{ opened: boolean; url: string }>;
  getAbletonStatus: () => Promise<{
    connected: boolean;
    host: string;
    port: number;
    tempo?: number;
    trackCount?: number;
    tracks?: Array<{ index: number; name: string; devices: string[] }>;
    masterDevices?: string[];
    error?: string;
  }>;
  syncAbletonProject: (payload: {
    config: ProducerConfig;
    includeMidi: boolean;
    includeNativeMixChain: boolean;
    stemNames?: string[];
  }) => Promise<{
    ok: boolean;
    tracksCreated: number;
    clipsCreated: number;
    devicesLoaded: number;
    error?: string;
  }>;
  installAbletonScript: () => Promise<{
    ok: boolean;
    installedPaths: string[];
    error?: string;
  }>;
  setAbletonPlayback: (playing: boolean) => Promise<{ status: string }>;
  executeAbletonChatPlan: (payload: {
    plans: Array<{
      trackName: string;
      nativeInstrument: string;
      midiRole?: 'drums' | 'bass' | 'pad' | 'arp';
      effects?: string[];
      automations?: Array<{
        deviceName: string;
        parameterName: string;
        curve: 'ramp-up' | 'ramp-down' | 'lfo-pulse';
        startValue?: number;
        endValue?: number;
        lengthBeats?: number;
      }>;
    }>;
    config: ProducerConfig;
  }) => Promise<{
    ok: boolean;
    tracksCreated: number;
    clipsCreated: number;
    devicesLoaded: number;
    automationsCreated: number;
    error?: string;
  }>;
  importAceStepWavToAbleton: (payload: {
    filePath: string;
    trackTitle: string;
    config: ProducerConfig;
    includeCompanionMidi?: boolean;
    includeNativeMixChain?: boolean;
  }) => Promise<{
    ok: boolean;
    audioTrackIndex?: number;
    clipLoaded?: boolean;
    tracksCreated: number;
    devicesLoaded: number;
    needsScriptUpdate?: boolean;
    error?: string;
  }>;
  chatWithProducer: (payload: {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    config: ProducerConfig;
    abletonConnected: boolean;
    engineerLessons?: Array<{
      id: string;
      vote: 'up' | 'down';
      subGenre: string;
      bpm: number;
      lesson: string;
      createdAt: string;
    }>;
  }) => Promise<{
    reply: string;
    rackPatch?: Partial<ProducerConfig>;
    generatePrompt?: boolean;
    awaitingConfirmation?: boolean;
    abletonTracks?: Array<{
      trackName: string;
      nativeInstrument: string;
      midiRole?: 'drums' | 'bass' | 'pad' | 'arp';
      effects?: string[];
      automations?: Array<{
        deviceName: string;
        parameterName: string;
        curve: 'ramp-up' | 'ramp-down' | 'lfo-pulse';
        startValue?: number;
        endValue?: number;
        lengthBeats?: number;
      }>;
    }>;
  }>;
  speakNeuralVoice: (payload: { text: string; voice?: string }) => Promise<{
    ok: boolean;
    audioBase64?: string;
    mimeType?: string;
    error?: string;
  }>;
  getAceStepStatus: () => Promise<AceStepStatus>;
  startAceStep: () => Promise<AceStepStatus>;
  stopAceStep: () => Promise<AceStepStatus>;
  cancelAceStepJob: () => Promise<{ ok: boolean }>;
  generateAceStepAudio: (payload: AceStepGeneratePayload) => Promise<AceStepGenerateResult>;
  downloadAceStepModels: (bundle: 'core' | 'lego-base' | 'lm') => Promise<{ ok: boolean; error?: string }>;
  setupAceStepEngine: () => Promise<{ ok: boolean; binaryPath?: string; backend?: string; error?: string }>;
  installAllAceStep: (
    includeBase?: boolean
  ) => Promise<{ ok: boolean; status?: AceStepStatus; error?: string }>;
  getAceFlashStatus: () => Promise<AceFlashStatus>;
  installAceFlash: () => Promise<{ ok: boolean; status?: AceFlashStatus; error?: string }>;
  startAceFlash: () => Promise<AceFlashStatus>;
  stopAceFlash: () => Promise<AceFlashStatus>;
  cancelAceFlashJob: () => Promise<{ ok: boolean }>;
  generateAceFlashAudio: (payload: AceFlashGeneratePayload) => Promise<AceStepGenerateResult>;
  reloadApp: () => Promise<{ ok: boolean }>;
  pickAceStepAudio: () => Promise<{ canceled: boolean; filePath?: string }>;
  pickAceStepOutputDir: () => Promise<{ canceled: boolean; dirPath?: string }>;
  openAceStepOutputDir: (filePath?: string) => Promise<{ ok: boolean; dir?: string }>;
  saveAceStepWavAs: (sourcePath: string) => Promise<{ saved: boolean; filePath?: string }>;
  onAceStepProgress: (listener: (ev: AceStepProgressEvent) => void) => () => void;
  getAceStepTrainerStatus: () => Promise<AceStepTrainerStatus>;
  pickAceStepTrainingFiles: () => Promise<{ canceled: boolean; filePaths: string[] }>;
  pickAceStepTrainingFolder: () => Promise<{ canceled: boolean; dirPath?: string }>;
  analyzeAceStepDatasetTracks: (payload: {
    inputPaths: string[];
    triggerTag?: string;
    styleHint?: string;
    existingTracks?: WavTrackAnalysis[];
  }) => Promise<AceStepDatasetSummary>;
  exportAceStepDatasetOnly: (payload: {
    tracks: WavTrackAnalysis[];
    datasetName: string;
    triggerTag?: string;
    styleHint?: string;
  }) => Promise<AceStepDatasetSummary>;
  startAceStepTraining: (payload: AceStepTrainPayload) => Promise<AceStepTrainResult>;
  cancelAceStepTraining: () => Promise<{ ok: boolean }>;
  openAceStepTrainerDir: (kind: 'datasets' | 'adapters' | 'runs') => Promise<{ ok: boolean; dir: string }>;
  onAceStepTrainerProgress: (listener: (ev: AceStepTrainerProgressEvent) => void) => () => void;
  getCoverArtStatus: () => Promise<CoverArtLocalStatus>;
  setupCoverArtLocal: () => Promise<{ ok: boolean; status?: CoverArtLocalStatus; error?: string }>;
  generateCoverArt: (payload: CoverArtGeneratePayload) => Promise<CoverArtGenerateResult>;
  saveCoverArtAs: (sourcePath: string) => Promise<{ saved: boolean; filePath?: string }>;
  openCoverArtDir: () => Promise<{ ok: boolean; dir: string }>;
  onCoverArtProgress: (listener: (ev: CoverArtProgressEvent) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
