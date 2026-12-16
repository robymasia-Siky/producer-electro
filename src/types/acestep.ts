export type AceStepTaskType =
  | 'text2music'
  | 'cover'
  | 'repaint'
  | 'lego'
  | 'extract'
  | 'complete';

export type AceStepSolver = 'euler' | 'dpm3m' | 'sde' | 'stork4';

export type AceStepLegoTrack =
  | 'vocals'
  | 'drums'
  | 'bass'
  | 'guitar'
  | 'keyboard'
  | 'percussion'
  | 'strings'
  | 'synth'
  | 'fx';

export interface AceStepModelInventory {
  dit: string[];
  lm: string[];
  textEnc: string[];
  vae: string[];
  adapters: string[];
  hasTurboModel: boolean;
  hasBaseModel: boolean;
  hasSynthCore: boolean;
}

export interface AceStepStatus {
  binaryFound: boolean;
  binaryPath: string | null;
  running: boolean;
  host: string;
  port: number;
  modelsDir: string;
  outputDir: string;
  models: AceStepModelInventory;
  backendError?: string;
}

export interface AceStepGeneratePayload {
  taskType: AceStepTaskType;
  caption: string;
  lyrics: string;
  trackTitle: string;
  bpm: number;
  keyscale?: string;
  durationSec: number;
  vocalLanguage?: string;
  useLm?: boolean;
  inferenceSteps?: number;
  solver?: AceStepSolver;
  coverNoFsq?: boolean;
  srcAudioPath?: string;
  refAudioPath?: string;
  audioCoverStrength?: number;
  coverNoiseStrength?: number;
  repaintingStart?: number;
  repaintingEnd?: number;
  legoTrack?: AceStepLegoTrack;
  outputDir?: string;
  activeOllamaModel?: string;
  adapter?: string;
  adapterScale?: number;
  preserveCaption?: boolean;
  isInstrumental?: boolean;
}

export type AceStepAdapterType = 'lora' | 'lokr' | 'dora' | 'loha' | 'oft';

export type AceStepModelVariant = 'turbo' | 'base' | 'sft';

export interface WavTrackAnalysis {
  id: string;
  filePath: string;
  fileName: string;
  relativePath: string;
  format: string;
  fileSizeBytes: number;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  durationSec: number;
  bpm: number;
  keyscale: string;
  timesignature: string;
  rmsDb: number;
  peakDb: number;
  dynamicRangeDb: number;
  spectralCentroidHz: number;
  brightness: 'dark' | 'warm' | 'balanced' | 'bright' | 'crisp';
  energy: 'ambient' | 'chill' | 'groovy' | 'energetic' | 'peak-time';
  caption: string;
  lyrics: string;
  isInstrumental: boolean;
  analysisEngine: 'python-librosa' | 'python-fft' | 'python-rms' | 'node-riff' | 'edited';
  analyzedAt: string;
}

export interface AceStepDatasetSummary {
  datasetDir: string;
  trackCount: number;
  totalDurationSec: number;
  datasetJsonPath?: string;
  tracks: WavTrackAnalysis[];
}

export interface AceStepTrainerStatus {
  hasVenv: boolean;
  hasSideStep: boolean;
  hasHuggingFaceCheckpoint: boolean;
  checkpointDir: string;
  adaptersDir: string;
  datasetDir: string;
  installedAdapters: string[];
  gpuDetected: string;
  vramTotalMb: number;
  isRunning: boolean;
  stage: string;
  progress: number;
  lastError?: string;
  pythonPath?: string;
}

export interface AceStepTrainPayload {
  adapterName: string;
  triggerTag: string;
  styleHint?: string;
  adapterType: AceStepAdapterType;
  modelVariant: AceStepModelVariant;
  epochs: number;
  learningRate: number;
  loraRank: number;
  maxDurationSec: number;
  normalizeMode: 'none' | 'peak' | 'lufs';
  targetLufs: number;
  lowVram8Gb: boolean;
  runAnalyzePass: boolean;
  datasetDir?: string;
  tracks: WavTrackAnalysis[];
  activeOllamaModel?: string;
}

export interface AceStepTrainResult {
  ok: boolean;
  adapterName: string;
  adapterPath?: string;
  datasetDir: string;
  trackCount: number;
  elapsedMs: number;
  message: string;
  logPath?: string;
}

export interface AceStepTrainerProgressEvent {
  stage: string;
  progress: number;
  message: string;
  logLine?: string;
}

export interface AceStepGenerateResult {
  ok: boolean;
  filePath?: string;
  fileName?: string;
  audioBase64?: string;
  taskType: AceStepTaskType;
  elapsedMs?: number;
  error?: string;
}

export interface AceStepProgressEvent {
  scope: 'download' | 'setup' | 'generate';
  pct: number;
  message: string;
  stepLabel?: string;
  completed?: boolean;
  downloadedMb?: number;
  totalMb?: number;
}

export type AceMusicEngineChoice = 'acestep-1.5' | 'ace-flash';

export interface AceFlashStatus {
  binaryFound: boolean;
  binaryPath: string | null;
  running: boolean;
  readiness: 'offline' | 'warming' | 'ready' | 'failed';
  port: number;
  lmBackend?: string;
  audioBackend?: string;
  audioDevice?: string;
  backendError?: string;
}

export interface AceFlashGeneratePayload {
  caption: string;
  lyrics: string;
  trackTitle: string;
  bpm: number;
  keyscale?: string;
  durationSec: number;
  vocalLanguage?: string;
  isInstrumental?: boolean;
  preserveCaption?: boolean;
  generateAbcScore?: boolean;
  outputDir?: string;
  activeOllamaModel?: string;
}
