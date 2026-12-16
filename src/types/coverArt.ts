export type CoverArtEngine =
  | 'local-sdxl'
  | 'cloudflare-flux'
  | 'huggingface-flux'
  | 'openai-compatible';

export interface CoverArtCloudSettings {
  cloudflareAccountId: string;
  cloudflareApiToken: string;
  huggingfaceToken: string;
  customEndpointUrl: string;
  customApiKey: string;
  customModel: string;
}

export interface CoverArtGeneratePayload {
  prompt: string;
  negativePrompt?: string;
  engine: CoverArtEngine;
  width?: number;
  height?: number;
  steps?: number;
  activeOllamaModel?: string;
  cloudSettings?: CoverArtCloudSettings;
}

export interface CoverArtGenerateResult {
  ok: boolean;
  imageBase64?: string;
  mimeType?: string;
  filePath?: string;
  engineUsed?: CoverArtEngine;
  elapsedMs?: number;
  error?: string;
}

export interface CoverArtLocalStatus {
  hasPython: boolean;
  hasDiffusers: boolean;
  hasSdxlModel: boolean;
  hasPrivateCloudflare?: boolean;
  gpuDetected: string;
  outputDir: string;
}

export interface CoverArtProgressEvent {
  scope: 'setup' | 'generate';
  pct: number;
  message: string;
  completed?: boolean;
}
