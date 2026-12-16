/**
 * Pure parsers and request builders for ServeurpersoCom/acestep.cpp (ace-server)
 */
import type {
  AceFlashGeneratePayload,
  AceStepGeneratePayload,
  AceStepModelInventory,
} from '../../src/types/acestep.ts';

const VOCAL_LANG_MAP: Record<string, string> = {
  English: 'en',
  Italiano: 'it',
  Español: 'es',
  Français: 'fr',
  Deutsch: 'de',
  Português: 'pt',
  Japanese: 'ja',
  Arabic: 'ar',
  'Jamaican Patois': 'en',
};

export function mapLanguageToAceCode(language?: string): string {
  if (!language) return 'en';
  return VOCAL_LANG_MAP[language] ?? 'en';
}

export function buildAceStepRequestBody(
  payload: AceStepGeneratePayload,
  availableDitModels: string[] = []
): Record<string, unknown> {
  const baseModel = availableDitModels.find((m) => m.toLowerCase().includes('base'));
  const turboModel = availableDitModels.find((m) => m.toLowerCase().includes('turbo'));

  const needsBase =
    payload.taskType === 'lego' ||
    payload.taskType === 'extract' ||
    payload.taskType === 'complete';
  const synthModel = needsBase
    ? baseModel || turboModel || ''
    : turboModel || baseModel || '';

  const inferenceSteps =
    payload.inferenceSteps && payload.inferenceSteps > 0
      ? payload.inferenceSteps
      : needsBase || synthModel.toLowerCase().includes('base')
        ? 50
        : 8;

  const shift = needsBase || synthModel.toLowerCase().includes('base') ? 1.0 : 3.0;
  const wireTaskType =
    payload.taskType === 'cover' && payload.coverNoFsq ? 'cover-nofsq' : payload.taskType;
  const isInstrumental = Boolean(
    payload.isInstrumental || payload.lyrics.trim() === '[Instrumental]'
  );

  const req: Record<string, unknown> = {
    task_type: wireTaskType,
    caption: payload.caption.trim(),
    lyrics: isInstrumental ? '[Instrumental]' : payload.lyrics.trim(),
    bpm: payload.bpm > 0 ? Math.round(payload.bpm) : 0,
    duration: payload.durationSec > 0 ? Math.round(payload.durationSec) : 60,
    vocal_language: isInstrumental ? 'unknown' : mapLanguageToAceCode(payload.vocalLanguage),
    output_format: 'wav16',
    inference_steps: inferenceSteps,
    shift,
    solver: payload.solver || 'euler',
    synth_batch_size: 1,
    lm_batch_size: 1,
  };

  if (payload.preserveCaption) {
    req.use_cot_caption = false;
  }

  if (payload.keyscale && payload.keyscale !== 'AI Decide') {
    req.keyscale = payload.keyscale;
  }
  if (synthModel) {
    req.synth_model = synthModel;
  }
  if (payload.adapter && payload.adapter.trim().length > 0) {
    req.adapter = payload.adapter.trim();
    const scale =
      typeof payload.adapterScale === 'number' && Number.isFinite(payload.adapterScale)
        ? Math.min(2, Math.max(0, payload.adapterScale))
        : 1.0;
    req.adapter_scale = Number(scale.toFixed(2));
  }

  if (payload.taskType === 'cover') {
    req.audio_cover_strength = payload.audioCoverStrength ?? 0.75;
    req.cover_noise_strength = payload.coverNoiseStrength ?? 0.2;
  } else if (payload.taskType === 'repaint') {
    req.repainting_start = payload.repaintingStart ?? 0;
    req.repainting_end = payload.repaintingEnd ?? 30;
  } else if (payload.taskType === 'lego' || payload.taskType === 'extract') {
    req.track = payload.legoTrack ?? 'synth';
  }

  return req;
}

/**
 * Extracts the first audio binary part (audio/wav or audio/mpeg) from
 * ace-server's multipart/mixed response (`multipart/mixed; boundary=ace-batch-boundary`).
 */
export function extractAudioFromMultipartMixed(
  bodyBuffer: Buffer,
  contentTypeHeader: string
): { audio: Buffer; mime: string } | null {
  const boundaryMatch = contentTypeHeader.match(/boundary=([^\s;]+)/i);
  const boundary = boundaryMatch ? boundaryMatch[1].replace(/^"|"$/g, '') : 'ace-batch-boundary';
  const delim = Buffer.from(`--${boundary}`);

  let pos = bodyBuffer.indexOf(delim);
  while (pos !== -1) {
    const afterDelim = pos + delim.length;
    if (bodyBuffer.subarray(afterDelim, afterDelim + 2).equals(Buffer.from('--'))) {
      break;
    }

    let headerStart = afterDelim;
    if (bodyBuffer[headerStart] === 13 && bodyBuffer[headerStart + 1] === 10) {
      headerStart += 2;
    } else if (bodyBuffer[headerStart] === 10) {
      headerStart += 1;
    }

    let headerEnd = bodyBuffer.indexOf(Buffer.from('\r\n\r\n'), headerStart);
    let sepLen = 4;
    if (headerEnd === -1) {
      headerEnd = bodyBuffer.indexOf(Buffer.from('\n\n'), headerStart);
      sepLen = 2;
    }
    if (headerEnd === -1) break;

    const headersText = bodyBuffer.subarray(headerStart, headerEnd).toString('utf8');
    const dataStart = headerEnd + sepLen;
    const nextBoundary = bodyBuffer.indexOf(delim, dataStart);
    if (nextBoundary === -1) break;

    let dataEnd = nextBoundary;
    if (bodyBuffer[dataEnd - 2] === 13 && bodyBuffer[dataEnd - 1] === 10) {
      dataEnd -= 2;
    } else if (bodyBuffer[dataEnd - 1] === 10) {
      dataEnd -= 1;
    }

    const mimeMatch = headersText.match(/content-type:\s*([^\r\n;]+)/i);
    const mime = mimeMatch ? mimeMatch[1].trim().toLowerCase() : '';
    if (mime.startsWith('audio/')) {
      return {
        audio: Buffer.from(bodyBuffer.subarray(dataStart, dataEnd)),
        mime,
      };
    }

    pos = nextBoundary;
  }

  return null;
}

export function sanitizeOutputFilename(trackTitle: string, taskType: string): string {
  const clean = trackTitle
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'producer_electro_track';
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `${clean}_${taskType}_${stamp}.wav`;
}

/**
 * Parses `/props` JSON returned by `acestep.cpp` (`ace-server`), supporting both
 * nested `{ models: { dit, lm, embedding, vae }, adapters }` and flat legacy schemas.
 */
export function parseAceStepPropsInventory(
  rawData: unknown
): Partial<AceStepModelInventory> | null {
  if (!rawData || typeof rawData !== 'object') return null;
  const data = rawData as {
    models?: {
      dit?: unknown;
      lm?: unknown;
      embedding?: unknown;
      text_enc?: unknown;
      vae?: unknown;
      adapters?: unknown;
    };
    dit?: unknown;
    lm?: unknown;
    embedding?: unknown;
    text_enc?: unknown;
    vae?: unknown;
    adapters?: unknown;
  };

  const scope = data.models && typeof data.models === 'object' ? data.models : data;
  const toStringList = (val: unknown): string[] =>
    Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string') : [];

  const dit = toStringList(scope.dit);
  const lm = toStringList(scope.lm);
  const textEnc = toStringList(scope.embedding ?? scope.text_enc ?? data.text_enc);
  const vae = toStringList(scope.vae);
  const adapters = toStringList(data.adapters ?? scope.adapters);

  return {
    dit,
    lm,
    textEnc,
    vae,
    adapters,
    hasTurboModel: dit.some((d) => d.toLowerCase().includes('turbo')),
    hasBaseModel: dit.some((d) => d.toLowerCase().includes('base')),
    hasSynthCore: dit.length > 0 && textEnc.length > 0 && vae.length > 0,
  };
}

/**
 * Builds `POST /api/sessions` JSON payload for `ACE-Music/ACE-Music-V1-Flash`.
 */
export function buildAceFlashRequestBody(
  payload: AceFlashGeneratePayload
): Record<string, unknown> {
  const isInst = Boolean(
    payload.isInstrumental || payload.lyrics.trim() === '[Instrumental]'
  );
  const caption = payload.caption.trim();

  const body: Record<string, unknown> = {
    caption,
    lyrics: isInst ? '' : payload.lyrics.trim(),
    duration: payload.durationSec > 0 ? Math.round(payload.durationSec) : 60,
    timesignature: '4',
    abc: Boolean(payload.generateAbcScore),
    streaming: false,
  };

  if (payload.bpm > 0) {
    body.bpm = Math.round(payload.bpm);
  }
  if (payload.keyscale && payload.keyscale !== 'AI Decide') {
    body.keyscale = payload.keyscale;
  }
  if (!isInst && payload.vocalLanguage) {
    body.language = mapLanguageToAceCode(payload.vocalLanguage);
  }
  if (payload.preserveCaption && caption.length > 0) {
    body.plan_caption = caption.slice(0, 2048);
    body.plan_caption_prompt = true;
  }

  return body;
}
