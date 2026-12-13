import net from 'node:net';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import type { MixMasteringState, ProducerConfig } from '../../src/types/producer';
import {
  buildMidiPackForConfig,
  type AbletonMidiNote,
  type AbletonMidiTrackPlan,
} from './midiPatternEngine.ts';

export interface AbletonAutomationSpec {
  deviceName: string;
  parameterName: string;
  curve: 'ramp-up' | 'ramp-down' | 'lfo-pulse';
  startValue?: number;
  endValue?: number;
  lengthBeats?: number;
}

export interface AbletonChatTrackPlan {
  trackName: string;
  nativeInstrument: string;
  midiRole?: 'drums' | 'bass' | 'pad' | 'arp';
  notes?: AbletonMidiNote[];
  effects?: string[];
  automations?: AbletonAutomationSpec[];
}

export function buildAutomationPoints(
  spec: AbletonAutomationSpec
): Array<{ time: number; duration: number; value: number }> {
  const beats = Math.max(1, Math.min(32, spec.lengthBeats ?? 16));
  const steps = beats * 2; // 8th-note resolution
  const dur = beats / steps;
  const start = Math.max(0, Math.min(1, spec.startValue ?? (spec.curve === 'ramp-down' ? 0.85 : 0.15)));
  const end = Math.max(0, Math.min(1, spec.endValue ?? (spec.curve === 'ramp-down' ? 0.15 : 0.9)));

  const pts: Array<{ time: number; duration: number; value: number }> = [];
  for (let i = 0; i < steps; i++) {
    const progress = steps > 1 ? i / (steps - 1) : 1;
    let value = start + (end - start) * progress;
    if (spec.curve === 'lfo-pulse') {
      value = 0.5 + 0.4 * Math.sin(progress * Math.PI * 4);
    }
    pts.push({
      time: Number((i * dur).toFixed(3)),
      duration: Number(dur.toFixed(3)),
      value: Number(Math.max(0, Math.min(1, value)).toFixed(3)),
    });
  }
  return pts;
}

export interface AbletonSessionInfo {
  connected: boolean;
  host: string;
  port: number;
  tempo?: number;
  trackCount?: number;
  tracks?: Array<{
    index: number;
    name: string;
    has_midi_input: boolean;
    has_audio_input: boolean;
    devices: string[];
  }>;
  masterDevices?: string[];
  error?: string;
}

export interface AbletonCommandResult<T = unknown> {
  status: 'success' | 'error';
  result?: T;
  message?: string;
}

export function sendAbletonCommand<T = unknown>(
  type: string,
  params: Record<string, unknown> = {},
  host = '127.0.0.1',
  port = 9877,
  timeoutMs = 5000
): Promise<AbletonCommandResult<T>> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    let raw = '';

    const finish = (res: AbletonCommandResult<T>) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(res);
    };

    socket.setTimeout(timeoutMs);
    socket.on('timeout', () => {
      finish({ status: 'error', message: `Timeout connecting to Ableton (${host}:${port})` });
    });
    socket.on('error', (err) => {
      finish({ status: 'error', message: err.message });
    });
    socket.on('data', (chunk) => {
      raw += chunk.toString('utf8');
      try {
        const parsed = JSON.parse(raw.trim()) as AbletonCommandResult<T>;
        finish(parsed);
      } catch {
        // Wait for complete JSON
      }
    });
    socket.on('close', () => {
      if (!settled) {
        try {
          const parsed = JSON.parse(raw.trim()) as AbletonCommandResult<T>;
          finish(parsed);
        } catch {
          finish({ status: 'error', message: 'Ableton closed connection without valid JSON' });
        }
      }
    });

    socket.connect(port, host, () => {
      socket.write(JSON.stringify({ type, params }));
    });
  });
}

export async function getAbletonStatus(host = '127.0.0.1', port = 9877): Promise<AbletonSessionInfo> {
  const res = await sendAbletonCommand<{
    tempo: number;
    track_count: number;
    tracks: AbletonSessionInfo['tracks'];
    master_devices: string[];
  }>('get_session_info', {}, host, port, 3000);

  if (res.status !== 'success' || !res.result) {
    return {
      connected: false,
      host,
      port,
      error: res.message || 'Ableton Live Remote Script non rilevato su porta 9877',
    };
  }

  return {
    connected: true,
    host,
    port,
    tempo: res.result.tempo,
    trackCount: res.result.track_count,
    tracks: res.result.tracks,
    masterDevices: res.result.master_devices,
  };
}

export function mapMixStateToNativeAbletonMasterChain(mix: MixMasteringState): string[] {
  const chain: string[] = [];
  if (mix.subMono.enabled) chain.push('Utility');
  if (mix.spectralTilt.enabled) chain.push('EQ Eight');
  if (mix.saturation.enabled) chain.push('Saturator');
  if (mix.busCompression.enabled) chain.push('Glue Compressor');
  if (mix.loudnessTarget.enabled || mix.headroomCeiling.enabled) chain.push('Limiter');
  return chain;
}

export function mapMixStateToNativeAbletonTrackFx(mix: MixMasteringState): string[] {
  const fx: string[] = [];
  if (mix.sidechain.enabled) fx.push('Compressor');
  if (mix.delayMatrix.enabled) fx.push('Echo');
  if (mix.reverbEngine.enabled) fx.push('Reverb');
  return fx;
}

export async function syncProjectToAbleton(
  config: ProducerConfig,
  options: {
    includeMidi: boolean;
    includeNativeMixChain: boolean;
    stemNames?: string[];
  },
  host = '127.0.0.1',
  port = 9877
): Promise<{
  ok: boolean;
  tracksCreated: number;
  clipsCreated: number;
  devicesLoaded: number;
  error?: string;
}> {
  const tempoRes = await sendAbletonCommand('set_tempo', { tempo: config.bpm }, host, port);
  if (tempoRes.status !== 'success') {
    return {
      ok: false,
      tracksCreated: 0,
      clipsCreated: 0,
      devicesLoaded: 0,
      error: tempoRes.message || 'Impossibile impostare il BPM in Ableton',
    };
  }

  let tracksCreated = 0;
  let clipsCreated = 0;
  let devicesLoaded = 0;
  const trackFx = options.includeNativeMixChain
    ? mapMixStateToNativeAbletonTrackFx(config.mixMastering)
    : [];

  // 1. Create Audio tracks for Suno Stems if provided
  if (options.stemNames && options.stemNames.length > 0) {
    for (const stemLabel of options.stemNames) {
      const trRes = await sendAbletonCommand<{ index: number }>(
        'create_audio_track',
        { index: -1, name: `SUNO STEM - ${stemLabel}` },
        host,
        port
      );
      if (trRes.status === 'success' && trRes.result) {
        tracksCreated++;
        for (const fxName of trackFx) {
          const devRes = await sendAbletonCommand<{ loaded: boolean }>(
            'load_device_by_name',
            { track_index: trRes.result.index, device_name: fxName },
            host,
            port
          );
          if (devRes.status === 'success' && devRes.result?.loaded) devicesLoaded++;
        }
      }
    }
  }

  // 2. Create MIDI tracks + AI/Theory MIDI clips + native Ableton instruments
  if (options.includeMidi) {
    const midiPlans: AbletonMidiTrackPlan[] = buildMidiPackForConfig(config);
    for (const plan of midiPlans) {
      const trRes = await sendAbletonCommand<{ index: number }>(
        'create_midi_track',
        { index: -1, name: plan.trackName },
        host,
        port
      );
      if (trRes.status === 'success' && trRes.result) {
        tracksCreated++;
        const trIdx = trRes.result.index;

        if (plan.nativeInstrument) {
          const instRes = await sendAbletonCommand<{ loaded: boolean }>(
            'load_device_by_name',
            { track_index: trIdx, device_name: plan.nativeInstrument },
            host,
            port
          );
          if (instRes.status === 'success' && instRes.result?.loaded) devicesLoaded++;
        }

        const clipRes = await sendAbletonCommand(
          'create_clip',
          {
            track_index: trIdx,
            clip_index: 0,
            length: plan.lengthBeats,
            name: plan.clipName,
          },
          host,
          port
        );
        if (clipRes.status === 'success') {
          const notesRes = await sendAbletonCommand(
            'add_notes_to_clip',
            {
              track_index: trIdx,
              clip_index: 0,
              notes: plan.notes,
            },
            host,
            port
          );
          if (notesRes.status === 'success') clipsCreated++;
        }

        for (const fxName of trackFx) {
          const devRes = await sendAbletonCommand<{ loaded: boolean }>(
            'load_device_by_name',
            { track_index: trIdx, device_name: fxName },
            host,
            port
          );
          if (devRes.status === 'success' && devRes.result?.loaded) devicesLoaded++;
        }
      }
    }
  }

  // 3. Load Native Master Mastering Chain
  if (options.includeNativeMixChain) {
    const masterChain = mapMixStateToNativeAbletonMasterChain(config.mixMastering);
    for (const devName of masterChain) {
      const devRes = await sendAbletonCommand<{ loaded: boolean }>(
        'load_device_by_name',
        { track_index: 'master', device_name: devName },
        host,
        port
      );
      if (devRes.status === 'success' && devRes.result?.loaded) devicesLoaded++;
    }
  }

  return { ok: true, tracksCreated, clipsCreated, devicesLoaded };
}

export async function executeAbletonChatPlan(
  plans: AbletonChatTrackPlan[],
  config: ProducerConfig,
  host = '127.0.0.1',
  port = 9877
): Promise<{
  ok: boolean;
  tracksCreated: number;
  clipsCreated: number;
  devicesLoaded: number;
  automationsCreated: number;
  error?: string;
}> {
  const tempoRes = await sendAbletonCommand('set_tempo', { tempo: config.bpm }, host, port);
  if (tempoRes.status !== 'success') {
    return {
      ok: false,
      tracksCreated: 0,
      clipsCreated: 0,
      devicesLoaded: 0,
      automationsCreated: 0,
      error: tempoRes.message || 'Ableton Live non raggiungibile su porta 9877',
    };
  }

  const defaultPack = buildMidiPackForConfig(config);
  const roleMap: Record<'drums' | 'bass' | 'pad' | 'arp', AbletonMidiTrackPlan> = {
    drums: defaultPack[0],
    bass: defaultPack[1],
    pad: defaultPack[2],
    arp: defaultPack[3],
  };

  let tracksCreated = 0;
  let clipsCreated = 0;
  let devicesLoaded = 0;
  let automationsCreated = 0;

  for (const plan of plans) {
    const trRes = await sendAbletonCommand<{ index: number }>(
      'create_midi_track',
      { index: -1, name: plan.trackName },
      host,
      port
    );
    if (trRes.status !== 'success' || !trRes.result) continue;
    tracksCreated++;
    const trIdx = trRes.result.index;

    if (plan.nativeInstrument) {
      const instRes = await sendAbletonCommand<{ loaded: boolean }>(
        'load_device_by_name',
        { track_index: trIdx, device_name: plan.nativeInstrument },
        host,
        port
      );
      if (instRes.status === 'success' && instRes.result?.loaded) devicesLoaded++;
    }

    for (const fx of plan.effects ?? []) {
      const fxRes = await sendAbletonCommand<{ loaded: boolean }>(
        'load_device_by_name',
        { track_index: trIdx, device_name: fx },
        host,
        port
      );
      if (fxRes.status === 'success' && fxRes.result?.loaded) devicesLoaded++;
    }

    const fallbackPlan = roleMap[plan.midiRole ?? 'arp'] ?? defaultPack[3];
    const notesToUse = plan.notes && plan.notes.length > 0 ? plan.notes : fallbackPlan.notes;

    const clipRes = await sendAbletonCommand(
      'create_clip',
      {
        track_index: trIdx,
        clip_index: 0,
        length: 16,
        name: `${plan.trackName} (${config.key})`,
      },
      host,
      port
    );
    if (clipRes.status === 'success') {
      const notesRes = await sendAbletonCommand(
        'add_notes_to_clip',
        { track_index: trIdx, clip_index: 0, notes: notesToUse },
        host,
        port
      );
      if (notesRes.status === 'success') clipsCreated++;

      for (const autoSpec of plan.automations ?? []) {
        const autoRes = await sendAbletonCommand(
          'add_clip_automation',
          {
            track_index: trIdx,
            clip_index: 0,
            device_name: autoSpec.deviceName,
            parameter_name: autoSpec.parameterName,
            points: buildAutomationPoints(autoSpec),
          },
          host,
          port
        );
        if (autoRes.status === 'success') automationsCreated++;
      }
    }
  }

  return { ok: true, tracksCreated, clipsCreated, devicesLoaded, automationsCreated };
}

export async function importAceStepWavToAbleton(
  payload: {
    filePath: string;
    trackTitle: string;
    config: ProducerConfig;
    includeCompanionMidi?: boolean;
    includeNativeMixChain?: boolean;
  },
  host = '127.0.0.1',
  port = 9877
): Promise<{
  ok: boolean;
  audioTrackIndex?: number;
  clipLoaded?: boolean;
  tracksCreated: number;
  devicesLoaded: number;
  needsScriptUpdate?: boolean;
  error?: string;
}> {
  const tempoRes = await sendAbletonCommand('set_tempo', { tempo: payload.config.bpm }, host, port);
  if (tempoRes.status !== 'success') {
    return {
      ok: false,
      tracksCreated: 0,
      devicesLoaded: 0,
      error: tempoRes.message || 'Ableton Live non connesso sulla porta 9877.',
    };
  }

  let tracksCreated = 0;
  let devicesLoaded = 0;

  const trackName = `WAV - ${(payload.trackTitle || 'ACE-Step Audio').slice(0, 32)}`;
  const trRes = await sendAbletonCommand<{ index: number }>(
    'create_audio_track',
    { index: -1, name: trackName },
    host,
    port
  );
  if (trRes.status !== 'success' || !trRes.result) {
    return {
      ok: false,
      tracksCreated: 0,
      devicesLoaded: 0,
      error: trRes.message || 'Impossibile creare la traccia Audio in Ableton.',
    };
  }

  tracksCreated++;
  const audioIdx = trRes.result.index;

  const clipRes = await sendAbletonCommand<{ loaded?: boolean }>(
    'create_audio_clip',
    {
      track_index: audioIdx,
      clip_index: 0,
      file_path: payload.filePath,
      name: payload.trackTitle || 'ACE-Step WAV',
      warping: true,
    },
    host,
    port
  );

  if (clipRes.status !== 'success') {
    const isUnknown = (clipRes.message || '').toLowerCase().includes('unknown command');
    return {
      ok: false,
      audioTrackIndex: audioIdx,
      tracksCreated,
      devicesLoaded,
      needsScriptUpdate: isUnknown,
      error: isUnknown
        ? 'Aggiorna il Remote Script da "5. Ableton Live → Installa Remote Script" per supportare importazione diretta WAV.'
        : clipRes.message || 'Impossibile caricare la clip WAV su Ableton.',
    };
  }

  if (payload.includeNativeMixChain !== false) {
    const trackFx = mapMixStateToNativeAbletonTrackFx(payload.config.mixMastering);
    const fxList = Array.from(new Set(['Utility', 'EQ Eight', ...trackFx]));
    for (const fxName of fxList) {
      const devRes = await sendAbletonCommand<{ loaded: boolean }>(
        'load_device_by_name',
        { track_index: audioIdx, device_name: fxName },
        host,
        port
      );
      if (devRes.status === 'success' && devRes.result?.loaded) devicesLoaded++;
    }

    const masterChain = mapMixStateToNativeAbletonMasterChain(payload.config.mixMastering);
    for (const devName of masterChain) {
      const devRes = await sendAbletonCommand<{ loaded: boolean }>(
        'load_device_by_name',
        { track_index: 'master', device_name: devName },
        host,
        port
      );
      if (devRes.status === 'success' && devRes.result?.loaded) devicesLoaded++;
    }
  }

  if (payload.includeCompanionMidi) {
    const syncRes = await syncProjectToAbleton(
      payload.config,
      { includeMidi: true, includeNativeMixChain: Boolean(payload.includeNativeMixChain) },
      host,
      port
    );
    tracksCreated += syncRes.tracksCreated;
    devicesLoaded += syncRes.devicesLoaded;
  }

  return {
    ok: true,
    audioTrackIndex: audioIdx,
    clipLoaded: Boolean(clipRes.result?.loaded),
    tracksCreated,
    devicesLoaded,
  };
}

export async function installAbletonRemoteScript(
  sourceDir: string
): Promise<{ ok: boolean; installedPaths: string[]; error?: string }> {
  const srcFile = path.join(sourceDir, 'ableton-remote-script', 'ProducerElectroAbleton', '__init__.py');
  try {
    const content = await fs.readFile(srcFile, 'utf8');
    const installedPaths: string[] = [];

    if (process.platform === 'win32') {
      const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
      const abletonRoot = path.join(appData, 'Ableton');
      try {
        const entries = await fs.readdir(abletonRoot, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isDirectory() && entry.name.startsWith('Live ')) {
            const targetDir = path.join(
              abletonRoot,
              entry.name,
              'Preferences',
              'User Remote Scripts',
              'ProducerElectroAbleton'
            );
            await fs.mkdir(targetDir, { recursive: true });
            await fs.writeFile(path.join(targetDir, '__init__.py'), content, 'utf8');
            installedPaths.push(targetDir);
          }
        }
      } catch {
        // Fallback to User Library
      }
      if (installedPaths.length === 0) {
        const docsTarget = path.join(
          os.homedir(),
          'Documents',
          'Ableton',
          'User Library',
          'Remote Scripts',
          'ProducerElectroAbleton'
        );
        await fs.mkdir(docsTarget, { recursive: true });
        await fs.writeFile(path.join(docsTarget, '__init__.py'), content, 'utf8');
        installedPaths.push(docsTarget);
      }
    } else {
      const targetDir = path.join(
        os.homedir(),
        'Music',
        'Ableton',
        'User Library',
        'Remote Scripts',
        'ProducerElectroAbleton'
      );
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(path.join(targetDir, '__init__.py'), content, 'utf8');
      installedPaths.push(targetDir);
    }

    return { ok: true, installedPaths };
  } catch (err) {
    return {
      ok: false,
      installedPaths: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
