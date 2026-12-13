import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAceStepRequestBody,
  extractAudioFromMultipartMixed,
  sanitizeOutputFilename,
} from '../electron/acestep/multipartParser.ts';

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
