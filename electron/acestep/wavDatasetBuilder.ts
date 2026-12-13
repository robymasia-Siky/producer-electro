import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { WavTrackAnalysis } from '../../src/types/acestep.ts';

export const SUPPORTED_AUDIO_EXTENSIONS = new Set([
  '.wav',
  '.mp3',
  '.flac',
  '.ogg',
  '.m4a',
  '.aiff',
  '.aif',
]);

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.venv-qlora',
  '.venv-sidestep',
  '__pycache__',
  '_tensors',
  'adapters',
  'trained_adapters',
  'checkpoints',
]);

const CAMELOT_MAP: Record<string, string> = {
  '1A': 'G# minor',
  '2A': 'D# minor',
  '3A': 'A# minor',
  '4A': 'F minor',
  '5A': 'C minor',
  '6A': 'G minor',
  '7A': 'D minor',
  '8A': 'A minor',
  '9A': 'E minor',
  '10A': 'B minor',
  '11A': 'F# minor',
  '12A': 'C# minor',
  '1B': 'B major',
  '2B': 'F# major',
  '3B': 'C# major',
  '4B': 'G# major',
  '5B': 'D# major',
  '6B': 'A# major',
  '7B': 'F major',
  '8B': 'C major',
  '9B': 'G major',
  '10B': 'D major',
  '11B': 'A major',
  '12B': 'E major',
};

export interface ParsedWavMetrics {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  durationSec: number;
  rmsDb: number;
  peakDb: number;
  dynamicRangeDb: number;
  spectralCentroidHz: number;
  brightness: WavTrackAnalysis['brightness'];
  energy: WavTrackAnalysis['energy'];
  bpmEstimate: number;
}

export interface PythonTrackAnalysisResult {
  filePath: string;
  ok: boolean;
  error?: string;
  sampleRate?: number;
  channels?: number;
  bitsPerSample?: number;
  durationSec?: number;
  bpm?: number;
  keyscale?: string;
  timesignature?: string;
  rmsDb?: number;
  peakDb?: number;
  dynamicRangeDb?: number;
  spectralCentroidHz?: number;
  brightness?: WavTrackAnalysis['brightness'];
  energy?: WavTrackAnalysis['energy'];
  analysisEngine?: 'python-librosa' | 'python-fft' | 'python-rms';
}

export function collectAudioFilesRecursive(inputPaths: string[]): string[] {
  const seen = new Set<string>();
  const collected: string[] = [];

  const visit = (targetPath: string) => {
    const resolved = path.resolve(targetPath);
    if (!fs.existsSync(resolved)) return;
    let stat: fs.Stats;
    try {
      stat = fs.statSync(resolved);
    } catch {
      return;
    }

    if (stat.isFile()) {
      const ext = path.extname(resolved).toLowerCase();
      if (SUPPORTED_AUDIO_EXTENSIONS.has(ext)) {
        const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
        if (!seen.has(key)) {
          seen.add(key);
          collected.push(resolved);
        }
      }
      return;
    }

    if (stat.isDirectory()) {
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(resolved, { withFileTypes: true });
      } catch {
        return;
      }
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (SKIP_DIRS.has(entry.name)) continue;
          visit(path.join(resolved, entry.name));
        } else if (entry.isFile()) {
          visit(path.join(resolved, entry.name));
        }
      }
    }
  };

  for (const p of inputPaths) {
    if (p && p.trim()) visit(p);
  }

  return collected;
}

export function extractFilenameHints(fileNameOrPath: string): {
  bpm?: number;
  keyscale?: string;
  styleTags: string[];
} {
  const base = path.basename(fileNameOrPath, path.extname(fileNameOrPath));
  const normalized = base.replace(/[_[\]()]+/g, ' ');

  let bpm: number | undefined;
  const bpmExplicit = normalized.match(/\b(6[5-9]|[7-9]\d|1\d\d|200)\s*bpm\b/i);
  if (bpmExplicit) {
    bpm = Number(bpmExplicit[1]);
  } else {
    const bpmToken = normalized.match(/(?:^|\s|-)(8\d|9\d|1[0-7]\d)(?:\s|-|$)/);
    if (bpmToken) {
      const candidate = Number(bpmToken[1]);
      if (candidate >= 85 && candidate <= 175) bpm = candidate;
    }
  }

  let keyscale: string | undefined;
  const camelotMatch = normalized.toUpperCase().match(/\b(1[0-2]|[1-9])([AB])\b/);
  if (camelotMatch) {
    keyscale = CAMELOT_MAP[`${camelotMatch[1]}${camelotMatch[2]}`];
  } else {
    const keyMatch = normalized.match(
      /(?:^|\s|-)([A-G](?:#|b)?)\s*(maj(?:or)?|min(?:or)?|m)(?=\s|-|$)/i
    );
    if (keyMatch) {
      const flatToSharp: Record<string, string> = {
        DB: 'C#',
        EB: 'D#',
        GB: 'F#',
        AB: 'G#',
        BB: 'A#',
      };
      const rawNote = keyMatch[1].charAt(0).toUpperCase() + keyMatch[1].slice(1);
      const note = flatToSharp[rawNote.toUpperCase()] || rawNote;
      const qual = keyMatch[2].toLowerCase().startsWith('maj') ? 'major' : 'minor';
      keyscale = `${note} ${qual}`;
    }
  }

  const lowerPath = fileNameOrPath.toLowerCase();
  const knownTags: Array<[RegExp, string]> = [
    [/melodic[\s_-]?techno/, 'melodic techno'],
    [/peak[\s_-]?time|hard[\s_-]?techno/, 'peak-time techno'],
    [/tech[\s_-]?house/, 'tech house'],
    [/deep[\s_-]?house/, 'deep house'],
    [/afro[\s_-]?house/, 'afro house'],
    [/progressive[\s_-]?house/, 'progressive house'],
    [/minimal|microhouse/, 'minimal electronic'],
    [/drum[\s_-]?and[\s_-]?bass|\bdnb\b/, 'drum and bass'],
    [/trance|psytrance/, 'trance'],
    [/synthwave|retrowave/, 'synthwave'],
    [/ambient|downtempo/, 'ambient electronic'],
    [/dubstep|bass[\s_-]?music/, 'bass music'],
    [/master|premaster/, 'mastered club mix'],
    [/kick|bassline|sub|arp|lead|pad|drum|stem/, 'production stem'],
  ];

  const styleTags: string[] = [];
  for (const [rx, label] of knownTags) {
    if (rx.test(lowerPath)) styleTags.push(label);
  }

  return { bpm, keyscale, styleTags };
}

function classifyBrightness(centroidHz: number): WavTrackAnalysis['brightness'] {
  if (centroidHz < 950) return 'dark';
  if (centroidHz < 1750) return 'warm';
  if (centroidHz < 2900) return 'balanced';
  if (centroidHz < 4400) return 'bright';
  return 'crisp';
}

function classifyEnergy(rmsDb: number, bpm: number): WavTrackAnalysis['energy'] {
  if (rmsDb < -24 && bpm < 105) return 'ambient';
  if (rmsDb < -17.5 || bpm < 112) return 'chill';
  if (rmsDb < -12 || bpm < 124) return 'groovy';
  if (rmsDb < -8.5 && bpm < 138) return 'energetic';
  return 'peak-time';
}

function computeMonoStats(
  mono: Float32Array,
  sampleRate: number,
  durationSec: number,
  channels: number,
  bitsPerSample: number
): ParsedWavMetrics {
  const n = mono.length;
  if (n === 0) {
    return {
      sampleRate,
      channels,
      bitsPerSample,
      durationSec,
      rmsDb: -60,
      peakDb: -60,
      dynamicRangeDb: 0,
      spectralCentroidHz: 1800,
      brightness: 'balanced',
      energy: 'groovy',
      bpmEstimate: 124,
    };
  }

  let sumSq = 0;
  let peak = 0;
  let zcr = 0;
  let diffSq = 0;
  let prev = mono[0];

  for (let i = 0; i < n; i++) {
    const s = mono[i];
    const abs = s < 0 ? -s : s;
    if (abs > peak) peak = abs;
    sumSq += s * s;
    if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) zcr++;
    const d = s - prev;
    diffSq += d * d;
    prev = s;
  }

  const rms = Math.sqrt(sumSq / n);
  const rmsDb = Number((20 * Math.log10(Math.max(rms, 1e-6))).toFixed(2));
  const peakDb = Number((20 * Math.log10(Math.max(peak, 1e-6))).toFixed(2));
  const dynamicRangeDb = Number(Math.max(0, peakDb - rmsDb).toFixed(2));

  // Estimate spectral tilt / centroid via weighted ZCR and first-difference ratio
  const zcrHz = ((zcr / Math.max(1, n - 1)) * sampleRate) / 2;
  const hfRatio = Math.sqrt(diffSq / Math.max(1e-12, sumSq));
  const spectralCentroidHz = Number(
    Math.min(9000, Math.max(350, zcrHz * 0.65 + hfRatio * sampleRate * 0.09)).toFixed(1)
  );

  // Sliding-window RMS onset envelope autocorrelation (~172 Hz precision)
  const hop = Math.max(128, Math.floor(sampleRate / 172));
  const win = hop * 8;
  const envLen = n > win ? Math.floor((n - win) / hop) : 0;
  let bpmEstimate = 124;

  if (envLen >= 250) {
    const csum = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) {
      const v = mono[i];
      csum[i + 1] = csum[i] + v * v;
    }
    const env = new Float32Array(envLen);
    for (let f = 0; f < envLen; f++) {
      const start = f * hop;
      const meanSq = Math.max(0, (csum[start + win] - csum[start]) / win);
      env[f] = Math.sqrt(meanSq);
    }

    const flux = new Float32Array(envLen);
    let fluxMean = 0;
    for (let f = 1; f < envLen; f++) {
      const df = env[f] - env[f - 1];
      flux[f] = df > 0 ? df : 0;
      fluxMean += flux[f];
    }
    fluxMean /= envLen;
    for (let f = 0; f < envLen; f++) flux[f] -= fluxMean;

    const envSr = sampleRate / hop;
    let bestScore = -Infinity;
    for (let bpm = 75; bpm <= 175; bpm++) {
      const lag = Math.round((60 / bpm) * envSr);
      if (lag < 1 || lag >= envLen - 1) continue;
      let acc = 0;
      const limit = envLen - lag;
      for (let i = 0; i < limit; i++) {
        acc += flux[i] * flux[i + lag];
      }
      let score = acc / Math.max(1, limit);
      if (bpm >= 115 && bpm <= 145) score *= 1.08;
      if (score > bestScore) {
        bestScore = score;
        bpmEstimate = bpm;
      }
    }
  }

  return {
    sampleRate,
    channels,
    bitsPerSample,
    durationSec: Number(durationSec.toFixed(2)),
    rmsDb,
    peakDb,
    dynamicRangeDb,
    spectralCentroidHz,
    brightness: classifyBrightness(spectralCentroidHz),
    energy: classifyEnergy(rmsDb, bpmEstimate),
    bpmEstimate,
  };
}

function decodeWavWindow(
  raw: Buffer,
  audioFormat: number,
  channels: number,
  bitsPerSample: number
): Float32Array {
  const bytesPerSample = Math.max(1, Math.floor(bitsPerSample / 8));
  const frameBytes = bytesPerSample * channels;
  const totalFrames = Math.floor(raw.length / frameBytes);
  const mono = new Float32Array(totalFrames);

  for (let i = 0; i < totalFrames; i++) {
    let acc = 0;
    const frameOffset = i * frameBytes;
    for (let ch = 0; ch < channels; ch++) {
      const off = frameOffset + ch * bytesPerSample;
      let val = 0;
      if (audioFormat === 3 && bitsPerSample === 32) {
        val = raw.readFloatLE(off);
      } else if (audioFormat === 3 && bitsPerSample === 64) {
        val = raw.readDoubleLE(off);
      } else if (bitsPerSample === 8) {
        val = (raw.readUInt8(off) - 128) / 128;
      } else if (bitsPerSample === 16) {
        val = raw.readInt16LE(off) / 32768;
      } else if (bitsPerSample === 24) {
        let v = raw[off] | (raw[off + 1] << 8) | (raw[off + 2] << 16);
        if (v & 0x800000) v -= 0x1000000;
        val = v / 8388608;
      } else if (bitsPerSample === 32) {
        val = raw.readInt32LE(off) / 2147483648;
      }
      acc += val;
    }
    mono[i] = acc / channels;
  }

  return mono;
}

export function parseWavBufferMetrics(buf: Buffer): ParsedWavMetrics {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Header RIFF/WAVE non valido');
  }

  let audioFormat = 1;
  let channels = 2;
  let sampleRate = 44100;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;

  let pos = 12;
  while (pos + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', pos, pos + 4);
    const chunkSize = buf.readUInt32LE(pos + 4);
    const payloadStart = pos + 8;

    if (chunkId === 'fmt ' && chunkSize >= 16 && payloadStart + 16 <= buf.length) {
      audioFormat = buf.readUInt16LE(payloadStart);
      channels = buf.readUInt16LE(payloadStart + 2);
      sampleRate = buf.readUInt32LE(payloadStart + 4);
      bitsPerSample = buf.readUInt16LE(payloadStart + 14);
      if (audioFormat === 65534 && chunkSize >= 26 && payloadStart + 26 <= buf.length) {
        audioFormat = buf.readUInt16LE(payloadStart + 24);
      }
    } else if (chunkId === 'data') {
      dataOffset = payloadStart;
      dataSize = Math.min(chunkSize, Math.max(0, buf.length - payloadStart));
      break;
    }

    pos = payloadStart + chunkSize + (chunkSize & 1);
  }

  if (dataOffset < 0 || sampleRate <= 0 || channels <= 0 || bitsPerSample <= 0) {
    throw new Error('Chunk fmt/data WAV mancante');
  }

  const frameBytes = Math.max(1, Math.floor(bitsPerSample / 8)) * channels;
  const totalFrames = Math.floor(dataSize / frameBytes);
  const durationSec = totalFrames / sampleRate;

  const maxAnalyzeFrames = Math.min(totalFrames, sampleRate * 45);
  const startFrame = totalFrames > maxAnalyzeFrames ? Math.floor(totalFrames * 0.2) : 0;
  const sliceStart = dataOffset + startFrame * frameBytes;
  const sliceEnd = Math.min(dataOffset + dataSize, sliceStart + maxAnalyzeFrames * frameBytes);
  const mono = decodeWavWindow(buf.subarray(sliceStart, sliceEnd), audioFormat, channels, bitsPerSample);

  return computeMonoStats(mono, sampleRate, durationSec, channels, bitsPerSample);
}

function parseWavFileStreaming(filePath: string): ParsedWavMetrics {
  const stat = fs.statSync(filePath);
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(12);
    if (fs.readSync(fd, header, 0, 12, 0) < 12) {
      throw new Error('File WAV troncato');
    }
    if (header.toString('ascii', 0, 4) !== 'RIFF' || header.toString('ascii', 8, 12) !== 'WAVE') {
      throw new Error('Header RIFF/WAVE non valido');
    }

    let audioFormat = 1;
    let channels = 2;
    let sampleRate = 44100;
    let bitsPerSample = 16;
    let dataOffset = -1;
    let dataSize = 0;

    let pos = 12;
    const chunkHdr = Buffer.alloc(8);
    while (pos + 8 <= stat.size) {
      if (fs.readSync(fd, chunkHdr, 0, 8, pos) < 8) break;
      const chunkId = chunkHdr.toString('ascii', 0, 4);
      const chunkSize = chunkHdr.readUInt32LE(4);
      const payloadStart = pos + 8;

      if (chunkId === 'fmt ' && chunkSize >= 16) {
        const readLen = Math.min(40, chunkSize);
        const fmtBuf = Buffer.alloc(readLen);
        fs.readSync(fd, fmtBuf, 0, readLen, payloadStart);
        audioFormat = fmtBuf.readUInt16LE(0);
        channels = fmtBuf.readUInt16LE(2);
        sampleRate = fmtBuf.readUInt32LE(4);
        bitsPerSample = fmtBuf.readUInt16LE(14);
        if (audioFormat === 65534 && readLen >= 26) {
          audioFormat = fmtBuf.readUInt16LE(24);
        }
      } else if (chunkId === 'data') {
        dataOffset = payloadStart;
        dataSize = Math.min(chunkSize, Math.max(0, stat.size - payloadStart));
        break;
      }

      pos = payloadStart + chunkSize + (chunkSize & 1);
    }

    if (dataOffset < 0 || sampleRate <= 0 || channels <= 0 || bitsPerSample <= 0) {
      throw new Error('Chunk fmt/data WAV mancante');
    }

    const frameBytes = Math.max(1, Math.floor(bitsPerSample / 8)) * channels;
    const totalFrames = Math.floor(dataSize / frameBytes);
    const durationSec = totalFrames / sampleRate;

    const maxAnalyzeFrames = Math.min(totalFrames, sampleRate * 45);
    const startFrame = totalFrames > maxAnalyzeFrames ? Math.floor(totalFrames * 0.2) : 0;
    const byteLength = maxAnalyzeFrames * frameBytes;
    const sampleBuf = Buffer.alloc(byteLength);
    const readBytes = fs.readSync(fd, sampleBuf, 0, byteLength, dataOffset + startFrame * frameBytes);
    const mono = decodeWavWindow(
      sampleBuf.subarray(0, readBytes),
      audioFormat,
      channels,
      bitsPerSample
    );

    return computeMonoStats(mono, sampleRate, durationSec, channels, bitsPerSample);
  } finally {
    fs.closeSync(fd);
  }
}

export function buildTechnicalCaption(params: {
  styleHint?: string;
  triggerTag?: string;
  bpm: number;
  keyscale: string;
  brightness: WavTrackAnalysis['brightness'];
  energy: WavTrackAnalysis['energy'];
  rmsDb: number;
  dynamicRangeDb: number;
  sampleRate: number;
  channels: number;
  fileStyleTags?: string[];
  isInstrumental?: boolean;
}): string {
  const parts: string[] = [];

  if (params.triggerTag?.trim()) {
    parts.push(params.triggerTag.trim());
  }
  if (params.styleHint?.trim()) {
    parts.push(params.styleHint.trim());
  }
  if (params.fileStyleTags?.length) {
    parts.push(params.fileStyleTags.join(', '));
  } else if (!params.styleHint?.trim()) {
    parts.push('electronic club production');
  }

  parts.push(`${Math.round(params.bpm)} BPM`);
  if (params.keyscale && params.keyscale !== 'Unknown') {
    parts.push(`key of ${params.keyscale}`);
  }

  const brightnessMap: Record<WavTrackAnalysis['brightness'], string> = {
    dark: 'deep warm sub-heavy low end, rolled-off highs',
    warm: 'warm analog saturation, smooth midrange',
    balanced: 'balanced full-range studio mix, clean transient separation',
    bright: 'bright shimmering top-end harmonics, crisp percussive transients',
    crisp: 'airy high-definition presence, ultra-crisp percussion and sheen',
  };
  parts.push(brightnessMap[params.brightness]);

  const energyMap: Record<WavTrackAnalysis['energy'], string> = {
    ambient: 'spacious atmospheric arrangement, wide stereo field',
    chill: 'laid-back hypnotic groove, breathable dynamics',
    groovy: 'tight rolling groove, punchy rhythmic pocket',
    energetic: 'driving high-energy arrangement, cohesive club compression',
    'peak-time': 'high-impact peak-time energy, dense modern mastering loudness',
  };
  parts.push(energyMap[params.energy]);

  if (params.dynamicRangeDb > 12) {
    parts.push('open dynamic headroom');
  } else if (params.dynamicRangeDb <= 7.5 && params.rmsDb > -11) {
    parts.push('loud club-ready mastered punch');
  }

  const chDesc = params.channels === 1 ? 'mono stem' : 'wide stereo mix';
  parts.push(chDesc);
  if (params.isInstrumental !== false) {
    parts.push('instrumental');
  }

  return Array.from(new Set(parts.filter(Boolean))).join(', ');
}

export function analyzeTrackNode(
  filePath: string,
  options?: { rootDir?: string; triggerTag?: string; styleHint?: string }
): WavTrackAnalysis {
  const resolved = path.resolve(filePath);
  const stat = fs.statSync(resolved);
  const ext = path.extname(resolved).toLowerCase();
  const hints = extractFilenameHints(resolved);
  const relativePath = options?.rootDir
    ? path.relative(path.resolve(options.rootDir), resolved)
    : path.basename(resolved);

  let metrics: ParsedWavMetrics;
  if (ext === '.wav') {
    metrics = parseWavFileStreaming(resolved);
  } else {
    metrics = {
      sampleRate: 44100,
      channels: 2,
      bitsPerSample: 16,
      durationSec: 180,
      rmsDb: -11.5,
      peakDb: -0.3,
      dynamicRangeDb: 11.2,
      spectralCentroidHz: 2100,
      brightness: 'balanced',
      energy: 'energetic',
      bpmEstimate: hints.bpm || 124,
    };
  }

  const finalBpm = hints.bpm || metrics.bpmEstimate;
  const finalKey = hints.keyscale || 'Unknown';
  const caption = buildTechnicalCaption({
    triggerTag: options?.triggerTag,
    styleHint: options?.styleHint,
    bpm: finalBpm,
    keyscale: finalKey,
    brightness: metrics.brightness,
    energy: metrics.energy,
    rmsDb: metrics.rmsDb,
    dynamicRangeDb: metrics.dynamicRangeDb,
    sampleRate: metrics.sampleRate,
    channels: metrics.channels,
    fileStyleTags: hints.styleTags,
    isInstrumental: true,
  });

  return {
    id: crypto.createHash('sha1').update(resolved).digest('hex').slice(0, 12),
    filePath: resolved,
    fileName: path.basename(resolved),
    relativePath,
    format: ext.replace('.', '').toUpperCase(),
    fileSizeBytes: stat.size,
    sampleRate: metrics.sampleRate,
    channels: metrics.channels,
    bitsPerSample: metrics.bitsPerSample,
    durationSec: metrics.durationSec,
    bpm: Math.round(finalBpm),
    keyscale: finalKey,
    timesignature: '4/4',
    rmsDb: metrics.rmsDb,
    peakDb: metrics.peakDb,
    dynamicRangeDb: metrics.dynamicRangeDb,
    spectralCentroidHz: metrics.spectralCentroidHz,
    brightness: metrics.brightness,
    energy: metrics.energy,
    caption,
    lyrics: '[Instrumental]',
    isInstrumental: true,
    analysisEngine: 'node-riff',
    analyzedAt: new Date().toISOString(),
  };
}

export function mergePythonAnalysis(
  base: WavTrackAnalysis,
  py: PythonTrackAnalysisResult,
  options?: { triggerTag?: string; styleHint?: string }
): WavTrackAnalysis {
  if (!py.ok) return base;
  const hints = extractFilenameHints(base.filePath);
  const pyBpm = typeof py.bpm === 'number' && py.bpm > 40 ? Math.round(py.bpm) : null;
  const bpm =
    hints.bpm && pyBpm && (Math.abs(hints.bpm - pyBpm) <= 3 || Math.abs(hints.bpm / 2 - pyBpm) <= 2 || Math.abs(hints.bpm * 2 - pyBpm) <= 2)
      ? hints.bpm
      : pyBpm ?? base.bpm;
  const keyscale =
    py.keyscale && py.keyscale !== 'Unknown'
      ? py.keyscale
      : base.keyscale !== 'Unknown'
      ? base.keyscale
      : hints.keyscale || 'Unknown';
  const brightness = py.brightness || base.brightness;
  const energy = py.energy || base.energy;
  const rmsDb = typeof py.rmsDb === 'number' ? py.rmsDb : base.rmsDb;
  const peakDb = typeof py.peakDb === 'number' ? py.peakDb : base.peakDb;
  const dynamicRangeDb =
    typeof py.dynamicRangeDb === 'number' ? py.dynamicRangeDb : base.dynamicRangeDb;
  const sampleRate = py.sampleRate || base.sampleRate;
  const channels = py.channels || base.channels;

  return {
    ...base,
    sampleRate,
    channels,
    bitsPerSample: py.bitsPerSample || base.bitsPerSample,
    durationSec: typeof py.durationSec === 'number' ? py.durationSec : base.durationSec,
    bpm,
    keyscale,
    timesignature: py.timesignature || base.timesignature,
    rmsDb,
    peakDb,
    dynamicRangeDb,
    spectralCentroidHz: py.spectralCentroidHz || base.spectralCentroidHz,
    brightness,
    energy,
    caption: buildTechnicalCaption({
      triggerTag: options?.triggerTag,
      styleHint: options?.styleHint,
      bpm,
      keyscale,
      brightness,
      energy,
      rmsDb,
      dynamicRangeDb,
      sampleRate,
      channels,
      fileStyleTags: hints.styleTags,
      isInstrumental: base.isInstrumental,
    }),
    analysisEngine: py.analysisEngine || 'python-fft',
    analyzedAt: new Date().toISOString(),
  };
}

function sanitizeStem(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'track';
}

export function writeSideStepDatasetFiles(
  tracks: WavTrackAnalysis[],
  outputDir: string,
  options: {
    datasetName: string;
    triggerTag?: string;
    styleHint?: string;
    linkOrCopyAudio?: boolean;
  }
): {
  datasetDir: string;
  audioDir: string;
  datasetJsonPath: string;
  sampleCount: number;
} {
  const datasetDir = path.resolve(outputDir);
  const audioDir = path.join(datasetDir, 'audio');
  fs.mkdirSync(audioDir, { recursive: true });

  const usedStems = new Set<string>();
  const samples: Array<Record<string, unknown>> = [];

  for (let i = 0; i < tracks.length; i++) {
    const tr = tracks[i];
    const ext = path.extname(tr.filePath) || '.wav';
    let stem = sanitizeStem(path.basename(tr.filePath, ext));
    if (usedStems.has(stem.toLowerCase())) {
      stem = `${String(i + 1).padStart(4, '0')}_${stem}`;
    }
    usedStems.add(stem.toLowerCase());

    const destAudio = path.join(audioDir, `${stem}${ext}`);
    const resolvedSrc = path.resolve(tr.filePath);

    if (options.linkOrCopyAudio !== false && fs.existsSync(resolvedSrc)) {
      if (resolvedSrc !== path.resolve(destAudio)) {
        try {
          if (fs.existsSync(destAudio)) fs.unlinkSync(destAudio);
          fs.linkSync(resolvedSrc, destAudio);
        } catch {
          fs.copyFileSync(resolvedSrc, destAudio);
        }
      }
    }

    const effectiveAudioPath =
      options.linkOrCopyAudio === false ? resolvedSrc : destAudio;

    const cleanLyrics = tr.isInstrumental
      ? tr.lyrics.trim() || '[Instrumental]'
      : tr.lyrics.trim();

    const genreValue = options.styleHint?.trim() || 'Electronic';
    const sidecarLines = [
      `caption: ${tr.caption}`,
      `genre: ${genreValue}`,
      `bpm: ${Math.round(tr.bpm)}`,
      `key: ${tr.keyscale === 'Unknown' ? '' : tr.keyscale}`,
      `signature: ${tr.timesignature || '4/4'}`,
      `is_instrumental: ${tr.isInstrumental ? 'true' : 'false'}`,
      `lyrics: ${cleanLyrics}`,
    ];

    const sidecarPath = path.join(audioDir, `${stem}.txt`);
    fs.writeFileSync(sidecarPath, `${sidecarLines.join('\n')}\n`, 'utf8');

    samples.push({
      id: tr.id,
      audio_path: effectiveAudioPath,
      filename: `${stem}${ext}`,
      caption: tr.caption,
      genre: genreValue,
      lyrics: cleanLyrics,
      raw_lyrics: cleanLyrics,
      formatted_lyrics: '',
      bpm: tr.bpm > 0 ? Math.round(tr.bpm) : null,
      keyscale: tr.keyscale === 'Unknown' ? '' : tr.keyscale,
      timesignature: tr.timesignature || '4/4',
      duration: Math.round(tr.durationSec),
      language: tr.isInstrumental ? 'unknown' : 'en',
      is_instrumental: tr.isInstrumental,
      custom_tag: options.triggerTag?.trim() || '',
      labeled: true,
      prompt_override: null,
      repeat: 1,
    });
  }

  const allInstrumental = tracks.every((t) => t.isInstrumental);
  const datasetJson = {
    metadata: {
      name: options.datasetName || 'producer_electro_dataset',
      custom_tag: options.triggerTag?.trim() || '',
      tag_position: 'prepend',
      created_at: new Date().toISOString(),
      num_samples: samples.length,
      all_instrumental: allInstrumental,
      genre_ratio: 0,
    },
    samples,
  };

  const datasetJsonPath = path.join(datasetDir, 'dataset.json');
  fs.writeFileSync(datasetJsonPath, JSON.stringify(datasetJson, null, 2), 'utf8');

  return {
    datasetDir,
    audioDir,
    datasetJsonPath,
    sampleCount: samples.length,
  };
}
