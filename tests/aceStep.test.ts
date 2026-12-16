import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildAceFlashRequestBody,
  buildAceStepRequestBody,
  extractAudioFromMultipartMixed,
  parseAceStepPropsInventory,
  sanitizeOutputFilename,
} from '../electron/acestep/multipartParser.ts';
import {
  analyzeTrackNode,
  collectAudioFilesRecursive,
  extractFilenameHints,
  parseWavBufferMetrics,
  writeSideStepDatasetFiles,
} from '../electron/acestep/wavDatasetBuilder.ts';
import {
  extractArrangementStructureSummary,
  prepareAceStepPromptInputs,
} from '../src/utils/aceStepPromptBridge.ts';
import {
  buildChatCoverPrompt,
  isChatImageRequest,
} from '../src/utils/coverArtSettings.ts';
import type { ProducerConfig } from '../src/types/producer.ts';

test('buildAceStepRequestBody builds valid payloads for text2music, cover, repaint, and lego', () => {
  const models = ['acestep-v15-turbo-Q8_0.gguf', 'acestep-v15-base-Q5_K_M.gguf'];

  const t2m = buildAceStepRequestBody(
    {
      taskType: 'text2music',
      caption: 'Melodic Techno, 126 BPM, F minor, Prophet-5',
      lyrics: '[Intro: ambient drone]',
      trackTitle: 'Obsidian Horizon',
      bpm: 126,
      keyscale: 'AI Decide',
      durationSec: 90,
      vocalLanguage: 'Italiano',
    },
    models
  );
  assert.equal(t2m.task_type, 'text2music');
  assert.equal(t2m.synth_model, 'acestep-v15-turbo-Q8_0.gguf');
  assert.equal(t2m.inference_steps, 8);
  assert.equal(t2m.output_format, 'wav16');
  assert.equal(t2m.vocal_language, 'it');
  assert.equal(t2m.keyscale, undefined);

  const lego = buildAceStepRequestBody(
    {
      taskType: 'lego',
      caption: 'Crisp analog drums',
      lyrics: '',
      trackTitle: 'Stem Drums',
      bpm: 132,
      keyscale: 'C minor',
      durationSec: 60,
      legoTrack: 'drums',
      srcAudioPath: 'backing.wav',
    },
    models
  );
  assert.equal(lego.task_type, 'lego');
  assert.equal(lego.synth_model, 'acestep-v15-base-Q5_K_M.gguf');
  assert.equal(lego.inference_steps, 50);
  assert.equal(lego.track, 'drums');
  assert.equal(lego.keyscale, 'C minor');

  const repaint = buildAceStepRequestBody(
    {
      taskType: 'repaint',
      caption: 'Huge drop transition',
      lyrics: '',
      trackTitle: 'Drop Edit',
      bpm: 128,
      durationSec: 120,
      repaintingStart: 30,
      repaintingEnd: 60,
      srcAudioPath: 'song.wav',
    },
    models
  );
  assert.equal(repaint.task_type, 'repaint');
  assert.equal(repaint.repainting_start, 30);
  assert.equal(repaint.repainting_end, 60);

  const cover = buildAceStepRequestBody(
    {
      taskType: 'cover',
      caption: 'Dub Techno version',
      lyrics: '',
      trackTitle: 'Dub Mix',
      bpm: 120,
      durationSec: 60,
      audioCoverStrength: 0.8,
      coverNoiseStrength: 0.15,
      srcAudioPath: 'orig.wav',
    },
    models
  );
  assert.equal(cover.task_type, 'cover');
  assert.equal(cover.audio_cover_strength, 0.8);
  assert.equal(cover.cover_noise_strength, 0.15);

  const coverNoFsq = buildAceStepRequestBody(
    {
      taskType: 'cover',
      coverNoFsq: true,
      solver: 'dpm3m',
      caption: 'Remix',
      lyrics: '',
      trackTitle: 'NoFSQ',
      bpm: 130,
      durationSec: 45,
      srcAudioPath: 'orig.wav',
    },
    models
  );
  assert.equal(coverNoFsq.task_type, 'cover-nofsq');
  assert.equal(coverNoFsq.solver, 'dpm3m');

  const extract = buildAceStepRequestBody(
    {
      taskType: 'extract',
      legoTrack: 'vocals',
      caption: '',
      lyrics: '',
      trackTitle: 'Vox Extract',
      bpm: 124,
      durationSec: 60,
      srcAudioPath: 'full.wav',
    },
    models
  );
  assert.equal(extract.task_type, 'extract');
  assert.equal(extract.synth_model, 'acestep-v15-base-Q5_K_M.gguf');
  assert.equal(extract.track, 'vocals');

  const complete = buildAceStepRequestBody(
    {
      taskType: 'complete',
      caption: 'Extended club outro',
      lyrics: '',
      trackTitle: 'Outro Complete',
      bpm: 126,
      durationSec: 90,
      srcAudioPath: 'part.wav',
    },
    models
  );
  assert.equal(complete.task_type, 'complete');
  assert.equal(complete.synth_model, 'acestep-v15-base-Q5_K_M.gguf');
});

test('extractAudioFromMultipartMixed extracts exact binary WAV payload from ace-server multipart response', () => {
  const fakeWav = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45, 0x0d, 0x0a, 0x01, 0x02]);
  const fakeLatent = Buffer.from([0x00, 0x00, 0x80, 0x3f]);
  const body = Buffer.concat([
    Buffer.from('--ace-batch-boundary\r\nContent-Type: audio/wav\r\n\r\n'),
    fakeWav,
    Buffer.from('\r\n--ace-batch-boundary\r\nContent-Type: application/octet-stream\r\nContent-Disposition: form-data; name="latent"\r\n\r\n'),
    fakeLatent,
    Buffer.from('\r\n--ace-batch-boundary--\r\n'),
  ]);

  const extracted = extractAudioFromMultipartMixed(
    body,
    'multipart/mixed; boundary=ace-batch-boundary'
  );
  assert.ok(extracted);
  assert.equal(extracted.mime, 'audio/wav');
  assert.equal(Buffer.compare(extracted.audio, fakeWav), 0);

  const empty = extractAudioFromMultipartMixed(
    Buffer.from('--ace-batch-boundary--\r\n'),
    'multipart/mixed; boundary=ace-batch-boundary'
  );
  assert.equal(empty, null);
});

test('sanitizeOutputFilename builds safe .wav filename', () => {
  const name = sanitizeOutputFilename('Obsidian Horizon (Club)!', 'text2music');
  assert.ok(name.startsWith('Obsidian_Horizon_Club_text2music_'));
  assert.ok(name.endsWith('.wav'));
});

test('buildAceStepRequestBody forwards LoRA adapter and clamps adapter_scale', () => {
  const models = ['acestep-v15-turbo-Q8_0.gguf'];
  const req = buildAceStepRequestBody(
    {
      taskType: 'text2music',
      caption: 'Dark Analog Techno',
      lyrics: '',
      trackTitle: 'AdapterTest',
      bpm: 132,
      durationSec: 60,
      adapter: 'my_signature_lora',
      adapterScale: 4.5,
    },
    models
  );
  assert.equal(req.adapter, 'my_signature_lora');
  assert.equal(req.adapter_scale, 2);

  const low = buildAceStepRequestBody(
    {
      taskType: 'text2music',
      caption: 'Dark Analog Techno',
      lyrics: '',
      trackTitle: 'AdapterLow',
      bpm: 132,
      durationSec: 60,
      adapter: 'my_lokr.safetensors',
      adapterScale: -0.5,
    },
    models
  );
  assert.equal(low.adapter, 'my_lokr.safetensors');
  assert.equal(low.adapter_scale, 0);
});

function makeSyntheticPulseWav(options: {
  sampleRate: number;
  channels: number;
  durationSec: number;
  bpm: number;
  includeJunkChunk?: boolean;
}): Buffer {
  const { sampleRate, channels, durationSec, bpm, includeJunkChunk } = options;
  const totalFrames = Math.floor(sampleRate * durationSec);
  const dataBytes = totalFrames * channels * 2;

  const junkPayload = includeJunkChunk ? Buffer.from('ABLETON_METADATA_CHUNK') : Buffer.alloc(0);
  const junkChunk = includeJunkChunk
    ? Buffer.concat([
        Buffer.from('JUNK'),
        (() => {
          const sz = Buffer.alloc(4);
          sz.writeUInt32LE(junkPayload.length, 0);
          return sz;
        })(),
        junkPayload,
        junkPayload.length % 2 === 1 ? Buffer.from([0]) : Buffer.alloc(0),
      ])
    : Buffer.alloc(0);

  const fmtChunk = Buffer.alloc(24);
  fmtChunk.write('fmt ', 0, 4, 'ascii');
  fmtChunk.writeUInt32LE(16, 4);
  fmtChunk.writeUInt16LE(1, 8); // PCM
  fmtChunk.writeUInt16LE(channels, 10);
  fmtChunk.writeUInt32LE(sampleRate, 12);
  fmtChunk.writeUInt32LE(sampleRate * channels * 2, 16);
  fmtChunk.writeUInt16LE(channels * 2, 20);
  fmtChunk.writeUInt16LE(16, 22);

  const dataHeader = Buffer.alloc(8);
  dataHeader.write('data', 0, 4, 'ascii');
  dataHeader.writeUInt32LE(dataBytes, 4);

  const pcm = Buffer.alloc(dataBytes);
  const beatIntervalSec = 60 / bpm;
  for (let i = 0; i < totalFrames; i++) {
    const t = i / sampleRate;
    const beatPos = t % beatIntervalSec;
    const env = Math.exp(-beatPos * 22);
    const sample = Math.sin(2 * Math.PI * 55 * t) * env * 0.85;
    const s16 = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
    for (let ch = 0; ch < channels; ch++) {
      pcm.writeInt16LE(s16, (i * channels + ch) * 2);
    }
  }

  const bodyLen = 4 + junkChunk.length + fmtChunk.length + 8 + dataBytes;
  const riff = Buffer.alloc(12);
  riff.write('RIFF', 0, 4, 'ascii');
  riff.writeUInt32LE(bodyLen, 4);
  riff.write('WAVE', 8, 4, 'ascii');

  return Buffer.concat([riff, junkChunk, fmtChunk, dataHeader, pcm]);
}

test('parseWavBufferMetrics skips extra RIFF chunks and measures WAV audio metrics accurately', () => {
  const wav = makeSyntheticPulseWav({
    sampleRate: 22050,
    channels: 2,
    durationSec: 6,
    bpm: 125,
    includeJunkChunk: true,
  });
  const metrics = parseWavBufferMetrics(wav);
  assert.equal(metrics.sampleRate, 22050);
  assert.equal(metrics.channels, 2);
  assert.equal(metrics.bitsPerSample, 16);
  assert.ok(metrics.durationSec >= 5.9 && metrics.durationSec <= 6.1);
  assert.ok(metrics.rmsDb < 0 && metrics.rmsDb > -30);
  assert.ok(metrics.peakDb <= 0 && metrics.peakDb > -3);
  assert.ok(Math.abs(metrics.bpmEstimate - 125) <= 3);
});

test('extractFilenameHints parses explicit BPM, key, and Camelot metadata', () => {
  const hints = extractFilenameHints('01_Deep_Hypnotic_128BPM_F#min_8A_Master.wav');
  assert.equal(hints.bpm, 128);
  assert.equal(hints.keyscale, 'A minor');
  assert.ok(hints.styleTags.includes('mastered club mix'));
});

test('collectAudioFilesRecursive and writeSideStepDatasetFiles handle unlimited tracks without caps', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pe-unlimited-wav-'));
  try {
    const nestedA = path.join(tmpRoot, 'batch_a');
    const nestedB = path.join(tmpRoot, 'batch_b', 'deep');
    fs.mkdirSync(nestedA, { recursive: true });
    fs.mkdirSync(nestedB, { recursive: true });

    const miniWav = makeSyntheticPulseWav({
      sampleRate: 16000,
      channels: 1,
      durationSec: 3.5,
      bpm: 130,
    });

    // Generate 65 WAV tracks across nested subfolders to confirm zero artificial limits
    for (let i = 1; i <= 65; i++) {
      const dir = i % 2 === 0 ? nestedA : nestedB;
      fs.writeFileSync(path.join(dir, `track_${String(i).padStart(3, '0')}_130bpm_Am.wav`), miniWav);
    }

    const found = collectAudioFilesRecursive([tmpRoot]);
    assert.equal(found.length, 65);

    const analyzed = found.map((fp) =>
      analyzeTrackNode(fp, {
        rootDir: tmpRoot,
        triggerTag: 'my_club_tag',
        styleHint: 'melodic techno',
      })
    );
    assert.equal(analyzed.length, 65);
    assert.ok(analyzed[0].caption.includes('my_club_tag'));
    assert.equal(analyzed[0].bpm, 130);
    assert.equal(analyzed[0].keyscale, 'A minor');

    const datasetOut = path.join(tmpRoot, 'dataset_out');
    const built = writeSideStepDatasetFiles(analyzed, datasetOut, {
      datasetName: 'unlimited_65',
      triggerTag: 'my_club_tag',
      styleHint: 'melodic techno',
      linkOrCopyAudio: true,
    });

    assert.equal(built.sampleCount, 65);
    assert.ok(fs.existsSync(built.datasetJsonPath));
    const parsedJson = JSON.parse(fs.readFileSync(built.datasetJsonPath, 'utf8'));
    assert.equal(parsedJson.metadata.num_samples, 65);
    assert.equal(parsedJson.samples.length, 65);

    const firstSidecar = path.join(built.audioDir, 'track_001_130bpm_Am.txt');
    assert.ok(fs.existsSync(firstSidecar));
    const sidecarText = fs.readFileSync(firstSidecar, 'utf8');
    assert.ok(sidecarText.includes('caption: my_club_tag'));
    assert.ok(sidecarText.includes('bpm: 130'));
    assert.ok(sidecarText.includes('key: A minor'));
    assert.ok(sidecarText.includes('is_instrumental: true'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('prepareAceStepPromptInputs carries Producer-AI Pro stylePrompt and metatags cleanly', () => {
  const arrangement = `[Instrumental]
[Intro: analog tape hiss and filtered sub pulse]
[Build-up: rising white noise and snappy snare roll]
[Drop: heavy rolling acid bassline and punchy kick]
[Outro: stripped minimal percussion fade]`;

  const inst = prepareAceStepPromptInputs({
    stylePrompt: 'Dark Melodic Techno, 128 BPM, F minor, TB-303',
    arrangementAndLyrics: arrangement,
    isInstrumental: true,
    fallbackCaption: 'Fallback',
    injectArrangementIntoCaption: true,
  });

  assert.equal(inst.usedProducerProPrompt, true);
  assert.equal(inst.lyrics, '[Instrumental]');
  assert.ok(inst.caption.startsWith('Dark Melodic Techno, 128 BPM, F minor, TB-303 | Arrangement:'));
  assert.ok(inst.caption.includes('Drop: heavy rolling acid bassline'));
  assert.ok(!inst.caption.includes('[Instrumental]'));

  const vocalArrangement = `[Intro]\n[Verse 1]\nNeon rain falling down on the avenue\n[Drop]\nFeel the rhythm move through you`;
  const vocal = prepareAceStepPromptInputs({
    stylePrompt: 'Peak-Time Techno, 134 BPM, female vocal hook',
    arrangementAndLyrics: vocalArrangement,
    isInstrumental: false,
    fallbackCaption: 'Fallback',
  });
  assert.equal(vocal.caption, 'Peak-Time Techno, 134 BPM, female vocal hook');
  assert.equal(vocal.lyrics, vocalArrangement);

  const summary = extractArrangementStructureSummary(arrangement);
  assert.ok(summary.includes('Intro:'));
  assert.ok(summary.includes('Outro:'));
});

test('buildAceStepRequestBody enforces instrumental sentinel and preserveCaption CoT lock', () => {
  const req = buildAceStepRequestBody(
    {
      taskType: 'text2music',
      caption: 'Hypnotic Dub Techno, 122 BPM | Arrangement: Intro -> Drop',
      lyrics: '[Instrumental]',
      trackTitle: 'Deep Dub',
      bpm: 122,
      durationSec: 120,
      vocalLanguage: 'Italiano',
      isInstrumental: true,
      preserveCaption: true,
    },
    ['acestep-v15-turbo-Q8_0.gguf']
  );

  assert.equal(req.lyrics, '[Instrumental]');
  assert.equal(req.vocal_language, 'unknown');
  assert.equal(req.use_cot_caption, false);
});

test('parseAceStepPropsInventory parses nested models and embedding key from live ace-server /props', () => {
  const parsed = parseAceStepPropsInventory({
    version: '2bc5143',
    models: {
      lm: ['acestep-5Hz-lm-1.7B-Q8_0.gguf'],
      embedding: ['Qwen3-Embedding-0.6B-Q8_0.gguf'],
      dit: ['acestep-v15-base-Q5_K_M.gguf', 'acestep-v15-turbo-Q8_0.gguf'],
      vae: ['vae-BF16.gguf'],
    },
    adapters: ['my_techno_lora'],
  });
  assert.ok(parsed);
  assert.equal(parsed.hasSynthCore, true);
  assert.equal(parsed.hasTurboModel, true);
  assert.equal(parsed.hasBaseModel, true);
  assert.deepEqual(parsed.textEnc, ['Qwen3-Embedding-0.6B-Q8_0.gguf']);
  assert.deepEqual(parsed.adapters, ['my_techno_lora']);
});

test('buildAceFlashRequestBody builds ACE-Music-V1-Flash /api/sessions payload cleanly', () => {
  const inst = buildAceFlashRequestBody({
    caption: 'Melodic Techno, 126 BPM, analog rolling bassline',
    lyrics: '[Instrumental]',
    trackTitle: 'FlashClub',
    bpm: 126,
    keyscale: 'A minor',
    durationSec: 120,
    vocalLanguage: 'Italiano',
    isInstrumental: true,
    preserveCaption: true,
    generateAbcScore: true,
  });
  assert.equal(inst.caption, 'Melodic Techno, 126 BPM, analog rolling bassline');
  assert.equal(inst.lyrics, '');
  assert.equal(inst.bpm, 126);
  assert.equal(inst.keyscale, 'A minor');
  assert.equal(inst.abc, true);
  assert.equal(inst.plan_caption_prompt, true);
  assert.equal(inst.language, undefined);

  const vocal = buildAceFlashRequestBody({
    caption: 'Electro Pop, 122 BPM, crisp vocals',
    lyrics: '[Verse 1]\nSotto le luci del club',
    trackTitle: 'FlashVocal',
    bpm: 122,
    durationSec: 90,
    vocalLanguage: 'Italiano',
    isInstrumental: false,
  });
  assert.equal(vocal.lyrics, '[Verse 1]\nSotto le luci del club');
  assert.equal(vocal.language, 'it');
});

test('Cover Art chat intent detection and prompt builder work cleanly', () => {
  assert.equal(isChatImageRequest('Crea una copertina cyberpunk con neon blu per questa traccia'), true);
  assert.equal(isChatImageRequest('Genera un’immagine futuristica per il mio EP'), true);
  assert.equal(isChatImageRequest('Imposta Melodic Techno a 126 BPM in F minor'), false);

  const cfg = {
    subGenre: 'Melodic Techno',
    moods: ['Dark', 'Hypnotic'],
    concept: 'Analog neon club',
  } as ProducerConfig;
  const prompt = buildChatCoverPrompt('crea una copertina neon futuristica con piramide', cfg);
  assert.ok(prompt.includes('neon futuristica con piramide'));
  assert.ok(prompt.includes('Melodic Techno'));
});
