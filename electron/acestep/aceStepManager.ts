import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';
import {
  buildAceStepRequestBody,
  extractAudioFromMultipartMixed,
  sanitizeOutputFilename,
} from './multipartParser.ts';
import type {
  AceStepGeneratePayload,
  AceStepGenerateResult,
  AceStepModelInventory,
  AceStepProgressEvent,
  AceStepStatus,
} from '../../src/types/acestep.ts';

const HF_REPO_BASE = 'https://huggingface.co/Serveurperso/ACE-Step-1.5-GGUF/resolve/main';

export type AceStepModelBundle = 'core' | 'lego-base' | 'lm';

const MODEL_BUNDLES: Record<AceStepModelBundle, string[]> = {
  core: [
    'vae-BF16.gguf',
    'Qwen3-Embedding-0.6B-Q8_0.gguf',
    'acestep-v15-turbo-Q8_0.gguf',
  ],
  'lego-base': ['acestep-v15-base-Q5_K_M.gguf'],
  lm: ['acestep-5Hz-lm-1.7B-Q8_0.gguf'],
};

function findVcvars64(): string | null {
  const roots = [
    'C:\\Program Files (x86)\\Microsoft Visual Studio',
    'C:\\Program Files\\Microsoft Visual Studio',
  ];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    for (const ver of ['18', '2022', '2019']) {
      for (const sku of ['BuildTools', 'Community', 'Professional', 'Enterprise']) {
        const candidate = path.join(root, ver, sku, 'VC', 'Auxiliary', 'Build', 'vcvars64.bat');
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return null;
}

function findVulkanSdkRoot(): string | null {
  if (process.env.VULKAN_SDK && fs.existsSync(process.env.VULKAN_SDK)) {
    return process.env.VULKAN_SDK;
  }
  if (fs.existsSync('C:\\VulkanSDK')) {
    const dirs = fs.readdirSync('C:\\VulkanSDK').sort().reverse();
    if (dirs.length > 0) return path.join('C:\\VulkanSDK', dirs[0]);
  }
  return null;
}

function findCudaToolkitRoot(): string | null {
  if (process.env.CUDA_PATH && fs.existsSync(process.env.CUDA_PATH)) {
    return process.env.CUDA_PATH;
  }
  const base = 'C:\\Program Files\\NVIDIA GPU Computing Toolkit\\CUDA';
  if (fs.existsSync(base)) {
    const dirs = fs.readdirSync(base).sort().reverse();
    if (dirs.length > 0) return path.join(base, dirs[0]);
  }
  return null;
}

function findFileRecursive(rootDir: string, targetName: string): string | null {
  if (!fs.existsSync(rootDir)) return null;
  const targetLower = targetName.toLowerCase();
  const stack = [rootDir];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && entry.name.toLowerCase() === targetLower) {
        return full;
      }
      if (entry.isDirectory()) {
        stack.push(full);
      }
    }
  }
  return null;
}

export class AceStepManager {
  private host = '127.0.0.1';
  private port = 8085;
  private serverProc: ChildProcess | null = null;
  private activeJobId: string | null = null;
  private customOutputDir: string | null = null;
  private customBinaryPath: string | null = null;

  getBaseDir(): string {
    try {
      return path.join(app.getPath('userData'), 'acestep');
    } catch {
      return path.join(os.homedir(), '.producer-electro', 'acestep');
    }
  }

  getModelsDir(): string {
    const workspaceModels = path.join(process.cwd(), 'acestep', 'models');
    if (fs.existsSync(workspaceModels)) return workspaceModels;
    return path.join(this.getBaseDir(), 'models');
  }

  getAdaptersDir(): string {
    const workspaceAdapters = path.join(process.cwd(), 'acestep', 'adapters');
    if (fs.existsSync(workspaceAdapters)) return workspaceAdapters;
    const workspaceModels = path.join(process.cwd(), 'acestep', 'models');
    if (fs.existsSync(workspaceModels)) return workspaceAdapters;
    return path.join(this.getBaseDir(), 'adapters');
  }

  private getSettingsFile(): string {
    return path.join(this.getBaseDir(), 'settings.json');
  }

  getOutputDir(): string {
    if (this.customOutputDir) return this.customOutputDir;
    try {
      const settingsPath = this.getSettingsFile();
      if (fs.existsSync(settingsPath)) {
        const parsed = JSON.parse(fs.readFileSync(settingsPath, 'utf8')) as { outputDir?: string };
        if (parsed.outputDir && typeof parsed.outputDir === 'string') {
          this.customOutputDir = parsed.outputDir;
          return parsed.outputDir;
        }
      }
    } catch {
      // ignore corrupted settings file
    }
    try {
      return path.join(app.getPath('documents'), 'Producer Electro', 'ACE-Step Output');
    } catch {
      return path.join(os.homedir(), 'Documents', 'Producer Electro', 'ACE-Step Output');
    }
  }

  setOutputDir(dirPath: string): void {
    this.customOutputDir = dirPath;
    try {
      fs.mkdirSync(this.getBaseDir(), { recursive: true });
      fs.writeFileSync(
        this.getSettingsFile(),
        JSON.stringify({ outputDir: dirPath }, null, 2),
        'utf8'
      );
    } catch {
      // ignore settings write error
    }
  }

  get endpoint(): string {
    return `http://${this.host}:${this.port}`;
  }

  findBinary(): string | null {
    if (this.customBinaryPath && fs.existsSync(this.customBinaryPath)) {
      return this.customBinaryPath;
    }
    const exeName = process.platform === 'win32' ? 'ace-server.exe' : 'ace-server';
    const candidates = [
      path.join(this.getBaseDir(), 'bin', exeName),
      path.join(process.cwd(), 'acestep', 'build', 'Release', exeName),
      path.join(process.cwd(), 'acestep', 'build', exeName),
      path.join(this.getBaseDir(), 'src', 'build', 'Release', exeName),
      path.join(this.getBaseDir(), 'src', 'build', exeName),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
    return null;
  }

  scanModelsOnDisk(): AceStepModelInventory {
    const dir = this.getModelsDir();
    const dit: string[] = [];
    const lm: string[] = [];
    const textEnc: string[] = [];
    const vae: string[] = [];
    const adapters = this.scanAdaptersOnDisk();

    if (fs.existsSync(dir)) {
      for (const file of fs.readdirSync(dir)) {
        if (!file.toLowerCase().endsWith('.gguf')) continue;
        const lower = file.toLowerCase();
        if (lower.includes('vae')) vae.push(file);
        else if (lower.includes('embedding') || lower.includes('qwen')) textEnc.push(file);
        else if (lower.includes('-lm-')) lm.push(file);
        else if (lower.includes('acestep-v')) dit.push(file);
      }
    }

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

  scanAdaptersOnDisk(): string[] {
    const adaptersDir = this.getAdaptersDir();
    if (!fs.existsSync(adaptersDir)) return [];
    const found: string[] = [];
    try {
      for (const entry of fs.readdirSync(adaptersDir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          const cfg = path.join(adaptersDir, entry.name, 'adapter_config.json');
          const hasSafetensors = fs
            .readdirSync(path.join(adaptersDir, entry.name))
            .some((f) => f.toLowerCase().endsWith('.safetensors'));
          if (fs.existsSync(cfg) || hasSafetensors) {
            found.push(entry.name);
          }
        } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.safetensors')) {
          found.push(entry.name);
        }
      }
    } catch {
      // ignore unreadable adapter entries
    }
    return found.sort((a, b) => a.localeCompare(b));
  }

  private async isServerHealthy(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${this.endpoint}/health`, { signal: controller.signal });
      clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  }

  private async fetchLiveProps(): Promise<Partial<AceStepModelInventory> | null> {
    try {
      const res = await fetch(`${this.endpoint}/props`);
      if (!res.ok) return null;
      const data = (await res.json()) as {
        dit?: string[];
        lm?: string[];
        text_enc?: string[];
        vae?: string[];
        adapters?: string[];
      };
      const dit = Array.isArray(data.dit) ? data.dit : [];
      const lm = Array.isArray(data.lm) ? data.lm : [];
      const textEnc = Array.isArray(data.text_enc) ? data.text_enc : [];
      const vae = Array.isArray(data.vae) ? data.vae : [];
      const adapters = Array.isArray(data.adapters) ? data.adapters : [];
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
    } catch {
      return null;
    }
  }

  async getStatus(): Promise<AceStepStatus> {
    const binaryPath = this.findBinary();
    const running = await this.isServerHealthy();
    const diskInventory = this.scanModelsOnDisk();
    const liveInventory = running ? await this.fetchLiveProps() : null;
    const adapters = Array.from(
      new Set([...(diskInventory.adapters || []), ...(liveInventory?.adapters || [])])
    ).sort((a, b) => a.localeCompare(b));
    const models: AceStepModelInventory = {
      dit: liveInventory?.dit?.length ? liveInventory.dit : diskInventory.dit,
      lm: liveInventory?.lm?.length ? liveInventory.lm : diskInventory.lm,
      textEnc: liveInventory?.textEnc?.length ? liveInventory.textEnc : diskInventory.textEnc,
      vae: liveInventory?.vae?.length ? liveInventory.vae : diskInventory.vae,
      adapters,
      hasTurboModel: liveInventory?.hasTurboModel ?? diskInventory.hasTurboModel,
      hasBaseModel: liveInventory?.hasBaseModel ?? diskInventory.hasBaseModel,
      hasSynthCore: liveInventory?.hasSynthCore ?? diskInventory.hasSynthCore,
    };

    return {
      binaryFound: Boolean(binaryPath),
      binaryPath,
      running,
      host: this.host,
      port: this.port,
      modelsDir: this.getModelsDir(),
      outputDir: this.getOutputDir(),
      models,
    };
  }

  async start(): Promise<AceStepStatus> {
    if (await this.isServerHealthy()) {
      return this.getStatus();
    }

    const binary = this.findBinary();
    if (!binary) {
      const st = await this.getStatus();
      return {
        ...st,
        backendError: 'Binario ace-server non trovato. Usa "Installa Binario C++" per compilarlo in 1 clic.',
      };
    }

    const modelsDir = this.getModelsDir();
    const adaptersDir = this.getAdaptersDir();
    fs.mkdirSync(modelsDir, { recursive: true });
    fs.mkdirSync(adaptersDir, { recursive: true });

    const args = [
      '--models',
      modelsDir,
      '--host',
      this.host,
      '--port',
      String(this.port),
    ];
    if (this.scanAdaptersOnDisk().length > 0) {
      args.push('--adapters', adaptersDir);
    }

    try {
      this.serverProc = spawn(binary, args, {
        cwd: path.dirname(binary),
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
        backendError: err instanceof Error ? err.message : 'Errore avvio ace-server',
      };
    }

    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 400));
      if (await this.isServerHealthy()) {
        return this.getStatus();
      }
    }

    const st = await this.getStatus();
    return {
      ...st,
      backendError: 'Timeout avvio ace-server su http://127.0.0.1:8085',
    };
  }

  stop(): void {
    if (this.serverProc && !this.serverProc.killed) {
      try {
        this.serverProc.kill();
      } catch {
        // ignore
      }
      this.serverProc = null;
    }
  }

  async restart(): Promise<AceStepStatus> {
    this.stop();
    await new Promise((r) => setTimeout(r, 400));
    return this.start();
  }

  async cancelCurrentJob(): Promise<{ ok: boolean }> {
    if (!this.activeJobId) return { ok: false };
    try {
      const res = await fetch(`${this.endpoint}/job?id=${encodeURIComponent(this.activeJobId)}&cancel=1`, {
        method: 'POST',
      });
      return { ok: res.ok };
    } catch {
      return { ok: false };
    }
  }

  async releaseOllamaVram(activeModel?: string): Promise<void> {
    try {
      const modelsToUnload = new Set<string>();
      if (activeModel) modelsToUnload.add(activeModel);
      try {
        const psRes = await fetch('http://127.0.0.1:11434/api/ps');
        if (psRes.ok) {
          const ps = (await psRes.json()) as { models?: Array<{ name?: string }> };
          for (const m of ps.models || []) {
            if (m.name) modelsToUnload.add(m.name);
          }
        }
      } catch {
        // ignore ps lookup failure
      }
      for (const m of modelsToUnload) {
        await fetch('http://127.0.0.1:11434/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: m, keep_alive: 0, messages: [] }),
        });
      }
    } catch {
      // Ollama not running or unreachable; safe to ignore
    }
  }

  private async pollJobUntilDone(
    jobId: string,
    onProgress?: (ev: AceStepProgressEvent) => void,
    startPct = 20,
    endPct = 90
  ): Promise<{ ok: boolean; error?: string }> {
    let tick = 0;
    while (true) {
      await new Promise((r) => setTimeout(r, 600));
      const res = await fetch(`${this.endpoint}/job?id=${encodeURIComponent(jobId)}`);
      if (!res.ok) {
        return { ok: false, error: `Job ${jobId} error HTTP ${res.status}` };
      }
      const data = (await res.json()) as { status?: string };
      if (data.status === 'done') {
        return { ok: true };
      }
      if (data.status === 'failed' || data.status === 'cancelled') {
        return { ok: false, error: `Generazione ${data.status}` };
      }
      tick++;
      const pct = Math.min(endPct, startPct + Math.round((tick / (tick + 12)) * (endPct - startPct)));
      onProgress?.({
        scope: 'generate',
        pct,
        message: 'Sintesi audio ACE-Step in corso su GPU/CPU...',
      });
    }
  }

  async generateAudio(
    payload: AceStepGeneratePayload,
    onProgress?: (ev: AceStepProgressEvent) => void
  ): Promise<AceStepGenerateResult> {
    const startedAt = Date.now();
    try {
      let status = await this.getStatus();
      if (!status.running) {
        onProgress?.({ scope: 'generate', pct: 5, message: 'Avvio server locale ACE-Step...' });
        status = await this.start();
        if (!status.running) {
          return {
            ok: false,
            taskType: payload.taskType,
            error: status.backendError || 'ace-server non attivo',
          };
        }
      }

      if (!status.models.hasSynthCore) {
        return {
          ok: false,
          taskType: payload.taskType,
          error: 'Modelli ACE-Step mancanti (servono VAE, Text-Encoder e DiT). Scarica il pacchetto Core.',
        };
      }

      if (
        (payload.taskType === 'lego' ||
          payload.taskType === 'extract' ||
          payload.taskType === 'complete') &&
        !status.models.hasBaseModel
      ) {
        return {
          ok: false,
          taskType: payload.taskType,
          error: `Il task "${payload.taskType}" richiede il modello Base (acestep-v15-base-Q5_K_M.gguf). Scaricalo dal pannello ACE-Step.`,
        };
      }

      if (payload.taskType !== 'text2music') {
        if (!payload.srcAudioPath || !fs.existsSync(payload.srcAudioPath)) {
          return {
            ok: false,
            taskType: payload.taskType,
            error: `Il task "${payload.taskType}" richiede un file audio sorgente (WAV o MP3).`,
          };
        }
      }

      onProgress?.({ scope: 'generate', pct: 10, message: 'Libero VRAM Ollama per ACE-Step...' });
      await this.releaseOllamaVram(payload.activeOllamaModel);

      let requestObj = buildAceStepRequestBody(payload, status.models.dit);

      // Optional 5Hz LM CoT pass only for text2music when LM is available and requested
      if (payload.taskType === 'text2music' && payload.useLm && status.models.lm.length > 0) {
        onProgress?.({ scope: 'generate', pct: 16, message: 'Espansione struttura & codici con ACE-Step 5Hz LM...' });
        const lmRes = await fetch(`${this.endpoint}/lm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestObj),
        });
        if (lmRes.ok) {
          const lmJob = (await lmRes.json()) as { id?: string };
          if (lmJob.id) {
            this.activeJobId = lmJob.id;
            const done = await this.pollJobUntilDone(lmJob.id, onProgress, 16, 42);
            if (done.ok) {
              const resBody = await fetch(`${this.endpoint}/job?id=${encodeURIComponent(lmJob.id)}&result=1`);
              if (resBody.ok) {
                const enriched = (await resBody.json()) as Array<Record<string, unknown>>;
                if (Array.isArray(enriched) && enriched[0]) {
                  const isInst = Boolean(
                    payload.isInstrumental || requestObj.lyrics === '[Instrumental]'
                  );
                  requestObj = {
                    ...enriched[0],
                    output_format: 'wav16',
                    synth_model: requestObj.synth_model,
                    ...(requestObj.adapter
                      ? {
                          adapter: requestObj.adapter,
                          adapter_scale: requestObj.adapter_scale,
                        }
                      : {}),
                    ...(requestObj.solver ? { solver: requestObj.solver } : {}),
                    ...(payload.preserveCaption
                      ? { caption: requestObj.caption, use_cot_caption: false }
                      : {}),
                    ...(isInst
                      ? { lyrics: '[Instrumental]', vocal_language: 'unknown' }
                      : {}),
                  };
                }
              }
            }
          }
        }
      }

      onProgress?.({ scope: 'generate', pct: 45, message: `Invio task ${payload.taskType} a ace-server...` });

      const hasSrcAudio = Boolean(
        payload.taskType !== 'text2music' &&
        payload.srcAudioPath &&
        fs.existsSync(payload.srcAudioPath)
      );
      const hasRefAudio = Boolean(payload.refAudioPath && fs.existsSync(payload.refAudioPath));

      let synthSubmit: Response;
      if (!hasSrcAudio && !hasRefAudio) {
        synthSubmit = await fetch(`${this.endpoint}/synth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestObj),
        });
      } else {
        const form = new FormData();
        form.append('request', JSON.stringify(requestObj));
        if (hasSrcAudio && payload.srcAudioPath) {
          const audioBytes = await fs.promises.readFile(payload.srcAudioPath);
          const ext = path.extname(payload.srcAudioPath).toLowerCase();
          const mime = ext === '.mp3' ? 'audio/mpeg' : 'audio/wav';
          form.append('audio', new Blob([audioBytes], { type: mime }), path.basename(payload.srcAudioPath));
        }
        if (hasRefAudio && payload.refAudioPath) {
          const refBytes = await fs.promises.readFile(payload.refAudioPath);
          const ext = path.extname(payload.refAudioPath).toLowerCase();
          const mime = ext === '.mp3' ? 'audio/mpeg' : 'audio/wav';
          form.append('ref_audio', new Blob([refBytes], { type: mime }), path.basename(payload.refAudioPath));
        }
        synthSubmit = await fetch(`${this.endpoint}/synth`, {
          method: 'POST',
          body: form,
        });
      }

      if (!synthSubmit.ok) {
        const errText = await synthSubmit.text();
        return {
          ok: false,
          taskType: payload.taskType,
          error: `ace-server HTTP ${synthSubmit.status}: ${errText}`,
        };
      }

      const submitJson = (await synthSubmit.json()) as { id?: string };
      if (!submitJson.id) {
        return { ok: false, taskType: payload.taskType, error: 'Job ID mancante da ace-server' };
      }

      this.activeJobId = submitJson.id;
      const done = await this.pollJobUntilDone(submitJson.id, onProgress, 48, 92);
      this.activeJobId = null;
      if (!done.ok) {
        return { ok: false, taskType: payload.taskType, error: done.error };
      }

      onProgress?.({ scope: 'generate', pct: 95, message: 'Salvataggio file WAV nella cartella di output...' });
      const resultRes = await fetch(`${this.endpoint}/job?id=${encodeURIComponent(submitJson.id)}&result=1`);
      if (!resultRes.ok) {
        return {
          ok: false,
          taskType: payload.taskType,
          error: `Errore download risultato HTTP ${resultRes.status}`,
        };
      }

      const contentType = resultRes.headers.get('content-type') || 'multipart/mixed; boundary=ace-batch-boundary';
      const arrayBuf = await resultRes.arrayBuffer();
      const bodyBuf = Buffer.from(arrayBuf);
      const extracted = extractAudioFromMultipartMixed(bodyBuf, contentType);
      const audioBuffer = extracted ? extracted.audio : bodyBuf;

      if (audioBuffer.byteLength < 64) {
        return { ok: false, taskType: payload.taskType, error: 'Output audio vuoto da ace-server' };
      }

      const outDir = payload.outputDir || this.getOutputDir();
      await fs.promises.mkdir(outDir, { recursive: true });
      const fileName = sanitizeOutputFilename(payload.trackTitle, payload.taskType);
      const filePath = path.join(outDir, fileName);
      await fs.promises.writeFile(filePath, audioBuffer);

      onProgress?.({ scope: 'generate', pct: 100, message: `WAV salvato: ${fileName}` });
      return {
        ok: true,
        filePath,
        fileName,
        audioBase64: audioBuffer.toString('base64'),
        taskType: payload.taskType,
        elapsedMs: Date.now() - startedAt,
      };
    } catch (err) {
      this.activeJobId = null;
      return {
        ok: false,
        taskType: payload.taskType,
        error: err instanceof Error ? err.message : 'Errore generazione ACE-Step',
      };
    }
  }

  async downloadModels(
    bundle: AceStepModelBundle,
    onProgress?: (ev: AceStepProgressEvent) => void
  ): Promise<{ ok: boolean; error?: string }> {
    const files = MODEL_BUNDLES[bundle] ?? [];
    const modelsDir = this.getModelsDir();
    await fs.promises.mkdir(modelsDir, { recursive: true });

    try {
      const pending: Array<{ file: string; size: number }> = [];
      for (const file of files) {
        const dest = path.join(modelsDir, file);
        if (fs.existsSync(dest) && fs.statSync(dest).size > 10_000_000) continue;
        const head = await fetch(`${HF_REPO_BASE}/${file}`, { method: 'HEAD', redirect: 'follow' });
        const len = Number(head.headers.get('content-length') || '0');
        pending.push({ file, size: Number.isFinite(len) ? len : 0 });
      }

      if (pending.length === 0) {
        onProgress?.({ scope: 'download', pct: 100, message: 'Modelli già presenti!' });
        return { ok: true };
      }

      const totalBytes = pending.reduce((sum, p) => sum + p.size, 0) || 1;
      const totalMb = Number((totalBytes / (1024 * 1024)).toFixed(1));
      let downloaded = 0;
      let lastEmitAt = 0;

      onProgress?.({
        scope: 'download',
        pct: 1,
        downloadedMb: 0,
        totalMb,
        stepLabel: 'Scaricamento Modelli GGUF',
        message: `Avvio download ${pending.length} file GGUF (${totalMb} MB)...`,
      });

      for (let fileIdx = 0; fileIdx < pending.length; fileIdx++) {
        const item = pending[fileIdx];
        const dest = path.join(modelsDir, item.file);
        const tmpDest = `${dest}.part`;
        const res = await fetch(`${HF_REPO_BASE}/${item.file}`, { redirect: 'follow' });
        if (!res.ok || !res.body) {
          return { ok: false, error: `Download ${item.file} fallito (HTTP ${res.status})` };
        }
        const stream = fs.createWriteStream(tmpDest);
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            await new Promise<void>((resolveWrite, rejectWrite) => {
              const ok = stream.write(Buffer.from(value), (err) => {
                if (err) rejectWrite(err);
                else resolveWrite();
              });
              if (!ok) stream.once('drain', resolveWrite);
            });
            downloaded += value.byteLength;
            const now = Date.now();
            const pct = Math.min(99, Math.round((downloaded / totalBytes) * 100));
            if (now - lastEmitAt >= 120 || pct >= 99) {
              lastEmitAt = now;
              const dlMb = Number((downloaded / (1024 * 1024)).toFixed(1));
              onProgress?.({
                scope: 'download',
                pct,
                downloadedMb: dlMb,
                totalMb,
                stepLabel: `File ${fileIdx + 1}/${pending.length}: ${item.file}`,
                message: `Scaricamento ${item.file} — ${dlMb} / ${totalMb} MB (${pct}%)`,
              });
            }
          }
        }
        await new Promise<void>((resolveEnd, rejectEnd) => {
          stream.end((err?: Error | null) => (err ? rejectEnd(err) : resolveEnd()));
        });
        await fs.promises.rename(tmpDest, dest);
      }

      onProgress?.({
        scope: 'download',
        pct: 100,
        completed: true,
        downloadedMb: totalMb,
        totalMb,
        stepLabel: 'Download Completato',
        message: '✔ Modelli GGUF scaricati e verificati su disco!',
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Errore download modelli ACE-Step',
      };
    }
  }

  private runStreamingCommand(
    cmd: string,
    args: string[],
    opts: {
      timeoutMs: number;
      basePct: number;
      maxPct: number;
      stepLabel: string;
      fallbackMessage: string;
      onProgress?: (ev: AceStepProgressEvent) => void;
    }
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(cmd, args, { windowsHide: true });
      let currentPct = opts.basePct;
      let lastTail = '';
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            child.kill();
          } catch {
            // ignore
          }
          reject(new Error(`Timeout comando (${Math.round(opts.timeoutMs / 1000)}s)`));
        }
      }, opts.timeoutMs);

      const onData = (buf: Buffer) => {
        const text = buf.toString('utf8');
        const lines = text.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
        for (const line of lines) {
          lastTail = line.slice(0, 140);
          const pctMatch = line.match(/(?:\[\s*(\d{1,3})%\]|Receiving objects:\s*(\d{1,3})%|Resolving deltas:\s*(\d{1,3})%)/);
          if (pctMatch) {
            const inner = Number(pctMatch[1] || pctMatch[2] || pctMatch[3] || 0);
            currentPct = Math.min(
              opts.maxPct,
              Math.max(currentPct, Math.round(opts.basePct + (inner / 100) * (opts.maxPct - opts.basePct)))
            );
          } else if (
            /\.(cpp|cc|c|cu|h|exe|dll|obj|lib|vcxproj)\b/i.test(line) ||
            /Building|Linking|Configuring|Cloning/i.test(line)
          ) {
            currentPct = Math.min(opts.maxPct - 1, currentPct + 1);
          }
          opts.onProgress?.({
            scope: 'setup',
            pct: currentPct,
            stepLabel: opts.stepLabel,
            message: `${opts.stepLabel}: ${lastTail || opts.fallbackMessage}`,
          });
        }
      };

      child.stdout?.on('data', onData);
      child.stderr?.on('data', onData);

      child.on('error', (err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        if (settled) return;
        settled = true;
        if (code === 0) {
          opts.onProgress?.({
            scope: 'setup',
            pct: opts.maxPct,
            stepLabel: opts.stepLabel,
            message: `${opts.stepLabel} completato.`,
          });
          resolve();
        } else {
          reject(new Error(lastTail || `Comando fallito (exit ${code})`));
        }
      });
    });
  }

  async setupEngine(
    onProgress?: (ev: AceStepProgressEvent) => void
  ): Promise<{ ok: boolean; binaryPath?: string; backend?: string; error?: string }> {
    const existing = this.findBinary();
    if (existing) {
      onProgress?.({
        scope: 'setup',
        pct: 100,
        completed: true,
        stepLabel: 'Binario C++',
        message: '✔ Binario ace-server già installato e pronto!',
      });
      return { ok: true, binaryPath: existing };
    }

    const baseDir = this.getBaseDir();
    const srcDir = path.join(baseDir, 'src');
    const binDir = path.join(baseDir, 'bin');
    await fs.promises.mkdir(baseDir, { recursive: true });
    await fs.promises.mkdir(binDir, { recursive: true });

    try {
      onProgress?.({
        scope: 'setup',
        pct: 5,
        stepLabel: 'Clone Repository',
        message: 'Clonazione ServeurpersoCom/acestep.cpp...',
      });
      if (!fs.existsSync(path.join(srcDir, '.git'))) {
        await this.runStreamingCommand(
          'git',
          ['clone', '--progress', '--recurse-submodules', '--depth', '1', 'https://github.com/ServeurpersoCom/acestep.cpp.git', srcDir],
          {
            timeoutMs: 300_000,
            basePct: 5,
            maxPct: 38,
            stepLabel: 'Download Sorgenti C++',
            fallbackMessage: 'Scaricamento sorgenti e submoduli GGML...',
            onProgress,
          }
        );
      } else {
        onProgress?.({
          scope: 'setup',
          pct: 38,
          stepLabel: 'Sorgenti C++',
          message: 'Sorgenti acestep.cpp già clonati.',
        });
      }

      const vcvars = process.platform === 'win32' ? findVcvars64() : null;
      const cuda = process.platform === 'win32' ? findCudaToolkitRoot() : null;
      const vulkan = process.platform === 'win32' ? findVulkanSdkRoot() : null;
      const gpuFlag = cuda ? '-DGGML_CUDA=ON' : vulkan ? '-DGGML_VULKAN=ON' : '-DGGML_CPU=ON';
      const backendLabel = cuda ? 'CUDA' : vulkan ? 'Vulkan' : 'CPU';

      if (process.platform === 'win32' && !vcvars) {
        return {
          ok: false,
          error: 'Visual Studio C++ Build Tools non trovato. Installa VS Build Tools 2022/2026 con CMake.',
        };
      }

      onProgress?.({
        scope: 'setup',
        pct: 40,
        stepLabel: `Build ${backendLabel}`,
        message: `Configurazione CMake (${backendLabel}) e compilazione ace-server...`,
      });

      const buildDir = path.join(srcDir, 'build');
      const batPath = path.join(baseDir, `build-acestep-${Date.now()}.cmd`);

      if (process.platform === 'win32') {
        const batLines = [
          '@echo off',
          `call "${vcvars}"`,
          'if errorlevel 1 exit /b 1',
          `cmake -S "${srcDir}" -B "${buildDir}" ${gpuFlag}`,
          'if errorlevel 1 exit /b 1',
          `cmake --build "${buildDir}" --config Release --target ace-server -j %NUMBER_OF_PROCESSORS%`,
          'if errorlevel 1 exit /b 1',
        ];
        await fs.promises.writeFile(batPath, `${batLines.join('\r\n')}\r\n`, 'utf8');
        try {
          await this.runStreamingCommand('cmd.exe', ['/c', batPath], {
            timeoutMs: 600_000,
            basePct: 40,
            maxPct: 95,
            stepLabel: `Compilazione ${backendLabel}`,
            fallbackMessage: `Compilazione ace-server (${backendLabel})...`,
            onProgress,
          });
        } finally {
          await fs.promises.unlink(batPath).catch(() => {});
        }
      } else {
        const shScript = `cmake -S "${srcDir}" -B "${buildDir}" -DCMAKE_BUILD_TYPE=Release && cmake --build "${buildDir}" --target ace-server -j 4`;
        await this.runStreamingCommand('sh', ['-c', shScript], {
          timeoutMs: 600_000,
          basePct: 40,
          maxPct: 95,
          stepLabel: `Compilazione ${backendLabel}`,
          fallbackMessage: `Compilazione ace-server (${backendLabel})...`,
          onProgress,
        });
      }

      const binName = process.platform === 'win32' ? 'ace-server.exe' : 'ace-server';
      const builtBin = path.join(buildDir, 'Release', binName);
      const altBuiltBin = path.join(buildDir, binName);
      const sourceBin = fs.existsSync(builtBin)
        ? builtBin
        : fs.existsSync(altBuiltBin)
        ? altBuiltBin
        : findFileRecursive(buildDir, binName);
      if (!sourceBin || !fs.existsSync(sourceBin)) {
        return { ok: false, error: 'Compilazione completata ma ace-server.exe non trovato in build.' };
      }

      onProgress?.({
        scope: 'setup',
        pct: 96,
        stepLabel: 'Installazione Binario',
        message: 'Copia binario ace-server e librerie DLL...',
      });

      const sourceFolder = path.dirname(sourceBin);
      for (const f of fs.readdirSync(sourceFolder)) {
        if (f.endsWith('.exe') || f.endsWith('.dll') || f.endsWith('.so') || f === 'ace-server') {
          await fs.promises.copyFile(path.join(sourceFolder, f), path.join(binDir, f));
        }
      }

      const finalBin = path.join(binDir, path.basename(sourceBin));
      onProgress?.({
        scope: 'setup',
        pct: 100,
        completed: true,
        stepLabel: 'Binario Pronto',
        message: `✔ Binario ace-server (${backendLabel}) installato con successo!`,
      });
      return { ok: true, binaryPath: finalBin, backend: backendLabel };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Errore compilazione ace-server',
      };
    }
  }

  async installAllRequired(
    includeBase = false,
    onProgress?: (ev: AceStepProgressEvent) => void
  ): Promise<{ ok: boolean; status?: AceStepStatus; error?: string }> {
    try {
      // Phase 1: Compile/install ace-server binary (0% -> 45%)
      const setupRes = await this.setupEngine((ev) => {
        onProgress?.({
          ...ev,
          scope: 'setup',
          pct: Math.min(45, Math.round((ev.pct / 100) * 45)),
          completed: false,
        });
      });
      if (!setupRes.ok) {
        return { ok: false, error: setupRes.error || 'Installazione binario ace-server fallita.' };
      }

      // Phase 2: Download Core GGUF (+ Base GGUF if requested) (45% -> 92%)
      const bundles: AceStepModelBundle[] = includeBase ? ['core', 'lego-base'] : ['core'];
      const sliceWidth = Math.floor(47 / bundles.length);
      for (let i = 0; i < bundles.length; i++) {
        const b = bundles[i];
        const offset = 45 + i * sliceWidth;
        const dlRes = await this.downloadModels(b, (ev) => {
          onProgress?.({
            ...ev,
            scope: 'download',
            pct: Math.min(92, offset + Math.round((ev.pct / 100) * sliceWidth)),
            completed: false,
          });
        });
        if (!dlRes.ok) {
          return { ok: false, error: dlRes.error || `Download bundle ${b} fallito.` };
        }
      }

      // Phase 3: Start ace-server & verify live health (93% -> 100%)
      onProgress?.({
        scope: 'setup',
        pct: 95,
        stepLabel: 'Avvio & Verifica Server',
        message: 'Avvio server ACE-Step in background e verifica modelli...',
      });
      const finalStatus = await this.restart();
      if (!finalStatus.binaryFound || !finalStatus.models.hasSynthCore) {
        return {
          ok: false,
          status: finalStatus,
          error: 'Installazione terminata ma i file Core o ace-server non risultano completi su disco.',
        };
      }

      onProgress?.({
        scope: 'setup',
        pct: 100,
        completed: true,
        stepLabel: 'Tutto Pronto',
        message: '✔ Tutti i file ACE-Step scaricati e installati! Reload studio in corso...',
      });

      return { ok: true, status: finalStatus };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Errore installazione completa ACE-Step',
      };
    }
  }
}
