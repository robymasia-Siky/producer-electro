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
}
