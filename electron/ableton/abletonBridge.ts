import net from 'node:net';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import type { MixMasteringState, ProducerConfig } from '../../src/types/producer';
import { buildMidiPackForConfig, type AbletonMidiTrackPlan } from './midiPatternEngine';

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
