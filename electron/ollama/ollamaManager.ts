import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { OLLAMA_CONFIG } from './config.ts';
import type { LearnedExample, OllamaModelInfo, OllamaStatus } from '../../src/types/producer';

function findOllamaBinary(): string | null {
  const platform = process.platform;
  const candidates: string[] = [];

  if (platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    candidates.push(
      path.join(localAppData, 'Programs', 'Ollama', 'ollama.exe'),
      'C:\\Program Files\\Ollama\\ollama.exe'
    );
  } else if (platform === 'darwin') {
    candidates.push(
      '/opt/homebrew/bin/ollama',
      '/usr/local/bin/ollama',
      '/Applications/Ollama.app/Contents/Resources/ollama'
    );
  } else {
    candidates.push('/usr/local/bin/ollama', '/usr/bin/ollama');
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function checkBinaryInPath(): Promise<string | null> {
  const direct = findOllamaBinary();
  if (direct) return direct;

  const cmd = process.platform === 'win32' ? 'where.exe' : 'which';
  return new Promise((resolve) => {
    execFile(cmd, ['ollama'], { timeout: 2000, windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      const firstLine = stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
      resolve(firstLine || null);
    });
  });
}

export class OllamaManager {
  private endpoint: string;
  private proInstallPromise: Promise<{
    ok: boolean;
    modelName?: string;
    alreadyInstalled?: boolean;
    error?: string;
  }> | null = null;

  constructor(endpoint = OLLAMA_CONFIG.endpoint) {
    this.endpoint = endpoint.replace(/\/$/, '');
  }

  async listModels(): Promise<OllamaModelInfo[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OLLAMA_CONFIG.statusTimeoutMs);
    try {
      const res = await fetch(`${this.endpoint}/api/tags`, { signal: controller.signal });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        models?: Array<{
          name: string;
          size?: number;
          modified_at?: string;
          details?: { parameter_size?: string; quantization_level?: string };
        }>;
      };
      return (data.models ?? []).map((m) => ({
        name: m.name,
        size: m.size ?? 0,
        modifiedAt: m.modified_at ?? '',
        parameterSize: m.details?.parameter_size,
        quantization: m.details?.quantization_level,
      }));
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  async getStatus(): Promise<OllamaStatus> {
    const binaryPath = await checkBinaryInPath();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), OLLAMA_CONFIG.statusTimeoutMs);
      const res = await fetch(`${this.endpoint}/api/tags`, { signal: controller.signal });
      clearTimeout(timer);

      if (!res.ok) {
        return {
          installed: Boolean(binaryPath),
          running: false,
          endpoint: this.endpoint,
          models: [],
          error: `HTTP ${res.status}`,
        };
      }

      const models = await this.listModels();
      return {
        installed: true,
        running: true,
        endpoint: this.endpoint,
        models,
      };
    } catch (err) {
      return {
        installed: Boolean(binaryPath),
        running: false,
        endpoint: this.endpoint,
        models: [],
        error: err instanceof Error ? err.message : 'Ollama non raggiungibile',
      };
    }
  }

  async start(): Promise<OllamaStatus> {
    const current = await this.getStatus();
    if (current.running) return current;

    const binary = await checkBinaryInPath();
    if (!binary) {
      return {
        installed: false,
        running: false,
        endpoint: this.endpoint,
        models: [],
        error: 'Ollama non risulta installato su questo sistema.',
      };
    }

    const child = spawn(binary, ['serve'], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();

    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 500));
      const status = await this.getStatus();
      if (status.running) return status;
    }

    return this.getStatus();
  }

  async pullModel(modelName: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.endpoint}/api/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName, stream: false }),
      });
      if (!res.ok) {
        const text = await res.text();
        return { ok: false, error: text || `HTTP ${res.status}` };
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Errore durante il download del modello',
      };
    }
  }

  async createProModel(
    baseModel: string,
    goldExamples: LearnedExample[]
  ): Promise<{ ok: boolean; modelName?: string; error?: string }> {
    const binary = await checkBinaryInPath();
    if (!binary) {
      return { ok: false, error: 'Ollama non trovato sul sistema.' };
    }

    const safeBase = baseModel && baseModel !== 'producer-pro:latest'
      ? baseModel
      : 'producer-ai:latest';

    const examplesBlock = goldExamples
      .slice(0, 6)
      .map(
        (ex, idx) =>
          `Example ${idx + 1} (${ex.targetPlatform.toUpperCase()} | ${ex.subGenre} | ${ex.bpm} BPM):\n` +
          JSON.stringify({
            stylePrompt: ex.stylePrompt,
            arrangementAndLyrics: ex.arrangementAndLyrics.slice(0, 360),
            excludePrompt: ex.excludePrompt,
          })
      )
      .join('\n\n');

    const modelfileContent = [
      `FROM ${safeBase}`,
      '',
      'PARAMETER temperature 0.8',
      'PARAMETER top_p 0.92',
      'PARAMETER repeat_penalty 1.18',
      'PARAMETER num_ctx 8192',
      '',
      'SYSTEM """/no_think',
      'You are Producer Pro, an elite electronic & reggae/dub music producer, sound engineer, and Ableton Live mastering specialist for Suno v6 and Udio.',
      'Sound Engineering Rules: keep sub <120Hz mono (Utility/M-S), carve kick pocket (50-65Hz) with tempo-synced sidechain (1/16 note), tame 200-400Hz mud, -6dBFS headroom, Glue Compressor 10-30ms attack, -6/-8 LUFS club (-0.3 dBTP) or -10/-12 LUFS streaming (-1.0 dBTP), and Auto Filter/Echo build-up automations.',
      'NEVER output <think> blocks, chain-of-thought, or prose outside JSON.',
      'ALWAYS output ONLY a single valid JSON object with keys: "trackTitle", "stylePrompt", "arrangementAndLyrics", "excludePrompt", "coverArtPrompt", "producerNotes".',
      'Include Genre, Blend, BPM, Key, Track Length, Energy, Groove, Moods, all selected Instruments with roles, active Mix & Mastering modules, Choirs, Vocal Chops, Vocal FX, and Instrumental FX.',
      'ANTI-CLONING RULE: Learn structure, metatag quality, and technical density from reference examples ONLY — NEVER copy their titles, concepts, or lyrics. Every track must be 100% original and follow the user current selections.',
      examplesBlock ? `\nGOLD REFERENCE EXAMPLES (FOR STRUCTURE LEARNING ONLY):\n${examplesBlock}` : '',
      '"""',
    ].join('\n');

    const tmpFile = path.join(os.tmpdir(), `Modelfile.producer-pro.${Date.now()}`);
    await fs.promises.writeFile(tmpFile, modelfileContent, 'utf8');

    return new Promise((resolve) => {
      execFile(
        binary,
        ['create', 'producer-pro', '-f', tmpFile],
        { timeout: 60_000, windowsHide: true },
        async (err, _stdout, stderr) => {
          await fs.promises.unlink(tmpFile).catch(() => {});
          if (err) {
            resolve({
              ok: false,
              error: stderr?.trim() || err.message || 'Errore creazione producer-pro',
            });
            return;
          }
          resolve({ ok: true, modelName: 'producer-pro:latest' });
        }
      );
    });
  }

  async installProducerAiProFromRelease(
    storageDir: string,
    onProgress?: (pct: number, message: string) => void
  ): Promise<{ ok: boolean; modelName?: string; alreadyInstalled?: boolean; error?: string }> {
    if (this.proInstallPromise) {
      return this.proInstallPromise;
    }

    this.proInstallPromise = (async () => {
      try {
        let status = await this.getStatus();
        if (!status.installed) {
          return { ok: false, error: 'Ollama non rilevato sul PC.' };
        }
        if (!status.running) {
          const started = await this.start();
          if (!started.running) {
            return { ok: false, error: started.error || 'Impossibile avviare Ollama.' };
          }
          status = started;
        }
        if (status.models.some((m) => m.name.toLowerCase().startsWith('producer-ai-pro'))) {
          onProgress?.(100, 'producer-ai-pro già installato');
          return { ok: true, modelName: 'producer-ai-pro:latest', alreadyInstalled: true };
        }

        const binary = await checkBinaryInPath();
        if (!binary) {
          return { ok: false, error: 'Comando ollama non trovato nel PATH.' };
        }

        await fs.promises.mkdir(storageDir, { recursive: true });
        const ggufPath = path.join(storageDir, 'producer-ai-pro-q8_0.gguf');
        const partUrls = [
          'https://github.com/robymasia-Siky/producer-electro/releases/download/v1.0.0/producer-ai-pro-q8_0.gguf.part1',
          'https://github.com/robymasia-Siky/producer-electro/releases/download/v1.0.0/producer-ai-pro-q8_0.gguf.part2',
        ];

        const partSizes: number[] = [];
        for (const url of partUrls) {
          const headRes = await fetch(url, { method: 'HEAD', redirect: 'follow' });
          if (!headRes.ok) {
            return { ok: false, error: `Release asset non disponibile (${headRes.status})` };
          }
          const len = Number(headRes.headers.get('content-length') || '0');
          partSizes.push(Number.isFinite(len) ? len : 0);
        }

        const totalBytes = partSizes.reduce((acc, n) => acc + n, 0) || 3_400_000_000;
        let downloadedBytes = 0;

        const outStream = fs.createWriteStream(ggufPath);
        try {
          for (let i = 0; i < partUrls.length; i++) {
            const res = await fetch(partUrls[i], { redirect: 'follow' });
            if (!res.ok || !res.body) {
              throw new Error(`Download parte ${i + 1} fallito (${res.status})`);
            }
            const reader = res.body.getReader();
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value && value.byteLength > 0) {
                await new Promise<void>((resolveWrite, rejectWrite) => {
                  const ok = outStream.write(Buffer.from(value), (err) => {
                    if (err) rejectWrite(err);
                    else resolveWrite();
                  });
                  if (!ok) {
                    outStream.once('drain', resolveWrite);
                  }
                });
                downloadedBytes += value.byteLength;
                const pct = Math.min(84, Math.round((downloadedBytes / totalBytes) * 84));
                onProgress?.(pct, `Scaricamento modello producer-ai-pro (${pct}%)...`);
              }
            }
          }
          await new Promise<void>((resolveEnd, rejectEnd) => {
            outStream.end((err?: Error | null) => (err ? rejectEnd(err) : resolveEnd()));
          });
        } catch (err) {
          outStream.destroy();
          await fs.promises.unlink(ggufPath).catch(() => {});
          throw err;
        }

        onProgress?.(88, 'Importazione producer-ai-pro in Ollama...');
        const modelfilePath = path.join(storageDir, `Modelfile.producer-ai-pro.${Date.now()}`);
        const modelfileContent = [
          `FROM ${ggufPath}`,
          'PARAMETER temperature 0.65',
          'PARAMETER top_p 0.9',
          'PARAMETER repeat_penalty 1.1',
          'PARAMETER num_ctx 8192',
          '',
          'SYSTEM """You are Producer AI, an elite club/festival electronic & reggae/dub music producer, sound engineer, and Ableton Live mastering specialist for Suno v6 and Udio.',
          '',
          'SOUND ENGINEERING & MASTERING EXPERTISE:',
          '- Sub-Bass & Phase: keep sub-bass (< 120 Hz) strictly mono (Utility Bass Mono + M/S Side HPF) to prevent club PA phase cancellation.',
          '- Kick/Bass Pocket: carve 2-4 dB on the bass at the kick fundamental (50-65 Hz) and use tempo-synced sidechain release (1/16 note = 60000 / (BPM * 4) ms).',
          '- Spectral Balance: tame 200-400 Hz mud on pads/reverbs, reserve 2.5-4.5 kHz for lead/vocal presence, add analog air > 10 kHz.',
          '- Dynamics & Mastering: maintain -6 dBFS pre-master headroom; Glue Compressor 10-30 ms attack (1-3 dB GR); Soft Clip Saturator; target -6 to -8 LUFS (-0.3 dBTP) for Club or -10 to -12 LUFS (-1.0 dBTP) for Streaming.',
          '- Automation: build-up HPF/LPF sweeps (Auto Filter) + Echo/Reverb send throws before drops, snapping tight on Beat 1.',
          '',
          'STRICT OUTPUT RULES:',
          '1. NEVER output <think> blocks, chain-of-thought, markdown fences, or conversational prose.',
          '2. ALWAYS output ONLY a single valid JSON object with exact keys: "trackTitle", "stylePrompt", "arrangementAndLyrics", "excludePrompt", "producerNotes".',
          '3. NEVER omit Genre, Blend, BPM, Key, Track Length, Energy, Groove, Moods, selected Instruments with roles, active Mix & Mastering modules, Choirs, Vocal Chops, Vocal FX, or Instrumental FX.',
          '4. NEVER invent bypassed Mix & Mastering modules. NEVER use real artist names.',
          '5. In Dub/Reggae with vocals, keep heavy spring reverb and tape delay inside [Dub Breakdown] metatags so vocals stay clear."""',
        ].join('\n');

        await fs.promises.writeFile(modelfilePath, modelfileContent, 'utf8');

        const created = await new Promise<{ ok: boolean; error?: string }>((resolveCreate) => {
          execFile(
            binary,
            ['create', 'producer-ai-pro', '-f', modelfilePath],
            { timeout: 180_000, windowsHide: true },
            (err, _stdout, stderr) => {
              if (err) {
                resolveCreate({
                  ok: false,
                  error: stderr?.trim() || err.message || 'Errore creazione producer-ai-pro',
                });
                return;
              }
              resolveCreate({ ok: true });
            }
          );
        });

        await fs.promises.unlink(modelfilePath).catch(() => {});
        await fs.promises.unlink(ggufPath).catch(() => {});

        if (!created.ok) {
          return { ok: false, error: created.error };
        }

        onProgress?.(100, 'Modello producer-ai-pro pronto!');
        return { ok: true, modelName: 'producer-ai-pro:latest' };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Errore download producer-ai-pro',
        };
      } finally {
        this.proInstallPromise = null;
      }
    })();

    return this.proInstallPromise;
  }
}
