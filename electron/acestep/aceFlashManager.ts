import { execSync, spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AceFlashGeneratePayload,
  AceFlashStatus,
  AceStepGenerateResult,
  AceStepProgressEvent,
} from '../../src/types/acestep.ts';
import {
  buildAceFlashRequestBody,
  sanitizeOutputFilename,
} from './multipartParser.ts';
import type { AceStepManager } from './aceStepManager.ts';

export class AceFlashManager {
  private readonly host = '127.0.0.1';
  private readonly port = 23765;
  private serverProc: ChildProcess | null = null;
  private activeSessionId: string | null = null;

  constructor(private readonly aceStepManager: AceStepManager) {}

  private get endpoint(): string {
    return `http://${this.host}:${this.port}`;
  }

  findBinary(): string | null {
    const exe = process.platform === 'win32' ? 'acemusic.exe' : 'acemusic';
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    const candidates = [
      path.join(localAppData, 'acemusic', exe),
      path.join(localAppData, 'acemusic', 'bin', exe),
      path.join(localAppData, 'Programs', 'ACE Music', exe),
      path.join(localAppData, 'Programs', 'acemusic', exe),
      path.join(os.homedir(), '.local', 'bin', exe),
      path.join(os.homedir(), '.acemusic', 'bin', exe),
      path.join(os.homedir(), '.cargo', 'bin', exe),
    ];

    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }

    try {
      const cmd = process.platform === 'win32' ? 'where acemusic' : 'which acemusic';
      const out = execSync(cmd, { encoding: 'utf8', timeout: 2500, windowsHide: true }).trim();
      const first = out.split(/\r?\n/)[0]?.trim();
      if (first && fs.existsSync(first)) return first;
    } catch {
      // not on PATH
    }

    return null;
  }

  private async fetchInfo(): Promise<{
    readiness?: 'warming' | 'ready' | 'failed';
    lm_backend?: string;
    audio_backend?: string;
    audio_device?: string;
  } | null> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${this.endpoint}/api/info`, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      return (await res.json()) as {
        readiness?: 'warming' | 'ready' | 'failed';
        lm_backend?: string;
        audio_backend?: string;
        audio_device?: string;
      };
    } catch {
      return null;
    }
  }

  async getStatus(): Promise<AceFlashStatus> {
    const binaryPath = this.findBinary();
    const info = await this.fetchInfo();
    const running = info !== null;
    return {
      binaryFound: Boolean(binaryPath),
      binaryPath,
      running,
      readiness: info?.readiness ?? 'offline',
      port: this.port,
      lmBackend: info?.lm_backend,
      audioBackend: info?.audio_backend,
      audioDevice: info?.audio_device,
    };
  }

  async installFlash(
    onProgress?: (ev: AceStepProgressEvent) => void
  ): Promise<{ ok: boolean; status?: AceFlashStatus; error?: string }> {
    onProgress?.({
      scope: 'setup',
      pct: 8,
      stepLabel: 'Installer ACE Music V1 Flash',
      message: 'Avvio installer ufficiale ACE-Music-V1-Flash (binario + ambiente)...',
    });

    try {
      await new Promise<void>((resolve, reject) => {
        const child =
          process.platform === 'win32'
            ? spawn(
                'powershell.exe',
                [
                  '-NoProfile',
                  '-ExecutionPolicy',
                  'Bypass',
                  '-Command',
                  'irm https://github.com/ACE-Music/ACE-Music-V1-Flash/releases/latest/download/install.ps1 | iex',
                ],
                { windowsHide: true }
              )
            : spawn(
                'sh',
                [
                  '-c',
                  'curl -fsSL https://github.com/ACE-Music/ACE-Music-V1-Flash/releases/latest/download/install.sh | sh',
                ],
                { windowsHide: true }
              );

        let pct = 10;
        let tail = '';
        const onData = (buf: Buffer) => {
          const text = buf.toString('utf8');
          const lines = text.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
          for (const line of lines) {
            tail = line.slice(0, 150);
            pct = Math.min(92, pct + 2);
            onProgress?.({
              scope: 'setup',
              pct,
              stepLabel: 'Installazione Flash',
              message: tail,
            });
          }
        };
        child.stdout?.on('data', onData);
        child.stderr?.on('data', onData);
        child.on('error', reject);
        child.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(tail || `Installer terminato con codice ${code}`));
        });
      });

      const status = await this.getStatus();
      onProgress?.({
        scope: 'setup',
        pct: 100,
        completed: true,
        stepLabel: 'Flash Installato',
        message: '✔ ACE Music V1 Flash installato! Avvia il servizio per generare.',
      });
      return { ok: true, status };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Installazione ACE Music V1 Flash fallita',
      };
    }
  }

  async start(onProgress?: (ev: AceStepProgressEvent) => void): Promise<AceFlashStatus> {
    const existingInfo = await this.fetchInfo();
    if (existingInfo) {
      return this.getStatus();
    }

    const bin = this.findBinary();
    if (!bin) {
      const st = await this.getStatus();
      return {
        ...st,
        backendError: 'Binario acemusic non trovato. Usa "Installa ACE Music V1 Flash" o l’installer ufficiale.',
      };
    }

    // Free RTX 4060 VRAM before starting Flash
    this.aceStepManager.stop();
    await this.aceStepManager.releaseOllamaVram();

    onProgress?.({
      scope: 'setup',
      pct: 30,
      stepLabel: 'Avvio Servizio Flash',
      message: 'Avvio servizio ACE Music V1 Flash (:23765)...',
    });

    const args = ['serve', '--host', this.host, '--port', String(this.port)];
    try {
      this.serverProc = spawn(bin, args, {
        cwd: path.dirname(bin),
        windowsHide: true,
        stdio: 'ignore',
      });
      this.serverProc.on('exit', () => {
        this.serverProc = null;
      });
    } catch (err) {
      const st = await this.getStatus();
      return {
        ...st,
        backendError: err instanceof Error ? err.message : 'Errore avvio acemusic serve',
      };
    }

    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const info = await this.fetchInfo();
      if (info && info.readiness === 'ready') {
        return this.getStatus();
      }
      if (info && info.readiness === 'failed') {
        const st = await this.getStatus();
        return { ...st, backendError: 'Warmup modelli ACE Music V1 Flash fallito.' };
      }
      onProgress?.({
        scope: 'setup',
        pct: Math.min(95, 35 + i),
        stepLabel: 'Warmup Flash',
        message: info?.readiness === 'warming' ? 'Caricamento Qwen3.5 2B + DiT in corso...' : 'Attesa avvio servizio :23765...',
      });
    }

    return this.getStatus();
  }

  async stop(): Promise<AceFlashStatus> {
    try {
      await fetch(`${this.endpoint}/api/shutdown`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
    } catch {
      // ignore if offline
    }
    if (this.serverProc && !this.serverProc.killed) {
      try {
        this.serverProc.kill();
      } catch {
        // ignore
      }
      this.serverProc = null;
    }
    return this.getStatus();
  }

  async cancelCurrentJob(): Promise<{ ok: boolean }> {
    if (!this.activeSessionId) return { ok: false };
    try {
      const res = await fetch(`${this.endpoint}/api/sessions/${encodeURIComponent(this.activeSessionId)}/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      return { ok: res.ok };
    } catch {
      return { ok: false };
    }
  }

  async generateAudio(
    payload: AceFlashGeneratePayload,
    onProgress?: (ev: AceStepProgressEvent) => void
  ): Promise<AceStepGenerateResult> {
    const startedAt = Date.now();
    try {
      onProgress?.({ scope: 'generate', pct: 5, message: 'Libero VRAM per ACE Music V1 Flash...' });
      this.aceStepManager.stop();
      await this.aceStepManager.releaseOllamaVram(payload.activeOllamaModel);

      let st = await this.getStatus();
      if (!st.running) {
        onProgress?.({ scope: 'generate', pct: 10, message: 'Avvio servizio ACE Music V1 Flash (:23765)...' });
        st = await this.start(onProgress);
        if (!st.running) {
          return {
            ok: false,
            taskType: 'text2music',
            error: st.backendError || 'Servizio ACE Music V1 Flash non avviato.',
          };
        }
      }

      const body = buildAceFlashRequestBody(payload);
      onProgress?.({ scope: 'generate', pct: 16, message: 'Invio sessione a ACE Music V1 Flash...' });
      const createRes = await fetch(`${this.endpoint}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!createRes.ok) {
        const errText = await createRes.text();
        return {
          ok: false,
          taskType: 'text2music',
          error: `Flash HTTP ${createRes.status}: ${errText}`,
        };
      }

      const created = (await createRes.json()) as { id?: string };
      if (!created.id) {
        return { ok: false, taskType: 'text2music', error: 'Session ID mancante da Flash' };
      }

      const sessionId = created.id;
      this.activeSessionId = sessionId;
      let cursor = 0;
      let pct = 20;

      while (true) {
        await new Promise((r) => setTimeout(r, 650));
        try {
          const evRes = await fetch(
            `${this.endpoint}/api/sessions/${encodeURIComponent(sessionId)}/events?since=${cursor}&progress=1`
          );
          if (evRes.ok) {
            const evData = (await evRes.json()) as {
              status?: string;
              events?: Array<{ event?: string; message?: string; stage?: string }>;
            };
            const list = Array.isArray(evData.events) ? evData.events : [];
            cursor += list.length;

            for (const ev of list) {
              if (ev.event === 'error') {
                this.activeSessionId = null;
                return { ok: false, taskType: 'text2music', error: ev.message || 'Errore generazione Flash' };
              }
              if (ev.event === 'lm_progress' || ev.event === 'dit' || ev.event === 'decoder') {
                pct = Math.min(92, pct + 3);
                onProgress?.({
                  scope: 'generate',
                  pct,
                  message:
                    ev.event === 'decoder'
                      ? 'Decodifica stereo 48kHz (Audio Decoder)...'
                      : ev.event === 'dit'
                      ? 'Sintesi DiT finestra audio...'
                      : `Generazione token musicali (${ev.stage || 'music'})...`,
                });
              }
            }

            if (evData.status === 'complete') break;
            if (evData.status === 'failed' || evData.status === 'stopped') {
              this.activeSessionId = null;
              return {
                ok: false,
                taskType: 'text2music',
                error: `Sessione Flash terminata (${evData.status})`,
              };
            }
          }
        } catch {
          // transient poll retry
        }
      }

      this.activeSessionId = null;
      onProgress?.({ scope: 'generate', pct: 95, message: 'Download file WAV 48kHz da Flash...' });
      const wavRes = await fetch(`${this.endpoint}/api/sessions/${encodeURIComponent(sessionId)}/wav`);
      if (!wavRes.ok) {
        return {
          ok: false,
          taskType: 'text2music',
          error: `Errore download WAV Flash HTTP ${wavRes.status}`,
        };
      }

      const audioBuffer = Buffer.from(await wavRes.arrayBuffer());
      const outDir = payload.outputDir || this.aceStepManager.getOutputDir();
      await fs.promises.mkdir(outDir, { recursive: true });
      const fileName = sanitizeOutputFilename(payload.trackTitle, 'flash');
      const filePath = path.join(outDir, fileName);
      await fs.promises.writeFile(filePath, audioBuffer);

      onProgress?.({ scope: 'generate', pct: 100, completed: true, message: `WAV Flash salvato: ${fileName}` });
      return {
        ok: true,
        filePath,
        fileName,
        audioBase64: audioBuffer.toString('base64'),
        taskType: 'text2music',
        elapsedMs: Date.now() - startedAt,
      };
    } catch (err) {
      this.activeSessionId = null;
      return {
        ok: false,
        taskType: 'text2music',
        error: err instanceof Error ? err.message : 'Errore generazione ACE Music V1 Flash',
      };
    }
  }
}
