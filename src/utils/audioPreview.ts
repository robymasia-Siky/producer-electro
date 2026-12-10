import type { GrooveFeel, KeyOption } from '../types/producer.ts';
import { CAMELOT_MAP } from './camelot.ts';

let sharedCtx: AudioContext | null = null;
let grooveTimer: number | null = null;
let grooveStep = 0;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function triggerKick(ctx: AudioContext, time: number, gainLevel = 0.55) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

  gain.gain.setValueAtTime(gainLevel, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.24);
}

function triggerHat(ctx: AudioContext, time: number, accent = false) {
  const bufferSize = Math.floor(ctx.sampleRate * 0.045);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(7200, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(accent ? 0.22 : 0.11, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

  src.connect(hp);
  hp.connect(gain);
  gain.connect(ctx.destination);
  src.start(time);
}

function triggerRimOrClap(ctx: AudioContext, time: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, time);
  osc.frequency.exponentialRampToValueAtTime(180, time + 0.06);

  gain.gain.setValueAtTime(0.24, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.08);
}

export function stopGroovePreview(): void {
  if (grooveTimer !== null) {
    window.clearInterval(grooveTimer);
    grooveTimer = null;
  }
  grooveStep = 0;
}

export function startGroovePreview(bpm: number, groove: GrooveFeel): void {
  stopGroovePreview();
  const ctx = getAudioCtx();
  if (!ctx) return;

  const safeBpm = Math.max(60, Math.min(200, bpm));
  const sixteenthMs = (60 / safeBpm / 4) * 1000;

  const runStep = () => {
    const step = grooveStep % 16;
    const now = ctx.currentTime;
    const swingOffsetSec =
      groove === 'Swung 16ths' && step % 2 === 1 ? (sixteenthMs * 0.22) / 1000 : 0;
    const t = now + swingOffsetSec;

    if (groove === 'Half-Time Dub') {
      if (step === 0) triggerKick(ctx, t, 0.62);
      if (step === 8) triggerRimOrClap(ctx, t);
      if (step % 4 === 2) triggerHat(ctx, t, true);
    } else if (groove === 'Broken / Syncopated') {
      if (step === 0 || step === 6 || step === 10) triggerKick(ctx, t, 0.55);
      if (step === 4 || step === 12) triggerRimOrClap(ctx, t);
      if (step % 2 === 0) triggerHat(ctx, t, step % 4 === 2);
    } else if (groove === 'Rolling 16th') {
      if (step % 4 === 0) triggerKick(ctx, t, 0.58);
      if (step === 4 || step === 12) triggerRimOrClap(ctx, t);
      triggerHat(ctx, t, step % 4 === 2);
    } else {
      // Straight 4/4 or Swung 16ths
      if (step % 4 === 0) triggerKick(ctx, t, 0.58);
      if (step === 4 || step === 12) triggerRimOrClap(ctx, t);
      if (step % 2 === 0 || groove === 'Swung 16ths') {
        triggerHat(ctx, t, step % 4 === 2);
      }
    }

    grooveStep++;
  };

  runStep();
  grooveTimer = window.setInterval(runStep, sixteenthMs);
}

export function playKeyPreview(key: KeyOption): void {
  const ctx = getAudioCtx();
  if (!ctx) return;

  const info = CAMELOT_MAP[key] ?? CAMELOT_MAP['A minor'];
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.linearRampToValueAtTime(0.22, now + 0.14);
  master.gain.exponentialRampToValueAtTime(0.001, now + 2.1);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(520, now + 2.0);

  filter.connect(master);
  master.connect(ctx.destination);

  // Sub root an octave below
  const subOsc = ctx.createOscillator();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(midiToFreq(info.rootMidi - 12), now);
  subOsc.connect(master);
  subOsc.start(now);
  subOsc.stop(now + 2.15);

  // Chord / Scale pad voices
  for (const semitone of info.intervals) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(info.rootMidi + semitone), now);
    osc.detune.setValueAtTime((semitone % 2 === 0 ? 1 : -1) * 6, now);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + 2.15);
  }
}
