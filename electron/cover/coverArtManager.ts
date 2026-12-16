import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';
import type {
  CoverArtGeneratePayload,
  CoverArtGenerateResult,
  CoverArtLocalStatus,
  CoverArtProgressEvent,
} from '../../src/types/coverArt.ts';
import type { AceStepManager } from '../acestep/aceStepManager.ts';

function findCoverScriptPath(): string | null {
  const candidates = [
    path.join(process.cwd(), 'scripts', 'generate_cover_art.py'),
    path.join(__dirname, '..', '..', 'scripts', 'generate_cover_art.py'),
    path.join(process.resourcesPath || '', 'scripts', 'generate_cover_art.py'),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

export function buildCloudflareFluxUrl(accountId: string): string {
  return `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId.trim())}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
}

export class CoverArtManager {
  constructor(private readonly aceStepManager: AceStepManager) {}

  getOutputDir(): string {
    try {
      return path.join(app.getPath('documents'), 'Producer Electro', 'Cover Art');
    } catch {
      return path.join(os.tmpdir(), 'producer-electro-covers');
    }
  }

  private getCoverVenvDir(): string {
    try {
      return path.join(app.getPath('userData'), 'cover-art', '.venv-cover');
    } catch {
      return path.join(os.homedir(), '.producer-electro', 'cover-art', '.venv-cover');
    }
  }

  private getPrivateCloudFile(): string {
    try {
      return path.join(app.getPath('userData'), 'cover-cloud.json');
    } catch {
      return path.join(os.homedir(), '.producer-electro', 'cover-cloud.json');
    }
  }

  private readPrivateCloudSettings(): {
    cloudflareAccountId?: string;
    cloudflareApiToken?: string;
    huggingfaceToken?: string;
  } {
    try {
      const fp = this.getPrivateCloudFile();
      if (!fs.existsSync(fp)) return {};
      const raw = fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, '');
      return JSON.parse(raw) as {
        cloudflareAccountId?: string;
        cloudflareApiToken?: string;
        huggingfaceToken?: string;
      };
    } catch {
      return {};
    }
  }

  private findCoverPython(): string | null {
    const candidates = [
      process.platform === 'win32'
        ? path.join(this.getCoverVenvDir(), 'Scripts', 'python.exe')
        : path.join(this.getCoverVenvDir(), 'bin', 'python'),
      process.platform === 'win32'
        ? path.join(process.cwd(), '.venv-qlora', 'Scripts', 'python.exe')
        : path.join(process.cwd(), '.venv-qlora', 'bin', 'python'),
      process.platform === 'win32'
        ? path.join(process.cwd(), 'acestep', 'trainer', '.venv-sidestep', 'Scripts', 'python.exe')
        : path.join(process.cwd(), 'acestep', 'trainer', '.venv-sidestep', 'bin', 'python'),
    ];
    for (const py of candidates) {
      if (fs.existsSync(py)) return py;
    }
    return null;
  }

  private hasDiffusersInstalled(pyPath: string): boolean {
    try {
      execSync(`"${pyPath}" -c "import diffusers, PIL, torch"`, {
        stdio: 'ignore',
        timeout: 6000,
        windowsHide: true,
      });
      return true;
    } catch {
      return false;
    }
  }

  private hasSdxlCached(): boolean {
    const hfHome = process.env.HF_HOME || path.join(os.homedir(), '.cache', 'huggingface');
    const modelHubDir = path.join(hfHome, 'hub', 'models--stabilityai--sdxl-turbo');
    return fs.existsSync(modelHubDir);
  }

  private detectGpu(): string {
    try {
      const out = execSync('nvidia-smi --query-gpu=name --format=csv,noheader', {
        encoding: 'utf8',
        timeout: 3000,
        windowsHide: true,
      }).trim();
      return out.split(/\r?\n/)[0]?.trim() || 'NVIDIA GPU';
    } catch {
      return 'CPU / Standard';
    }
  }

  getStatus(): CoverArtLocalStatus {
    const py = this.findCoverPython();
    const hasDiffusers = py ? this.hasDiffusersInstalled(py) : false;
    const priv = this.readPrivateCloudSettings();
    return {
      hasPython: Boolean(py),
      hasDiffusers,
      hasSdxlModel: this.hasSdxlCached(),
      hasPrivateCloudflare: Boolean(priv.cloudflareAccountId && priv.cloudflareApiToken),
      gpuDetected: this.detectGpu(),
      outputDir: this.getOutputDir(),
    };
  }

  private runProcessProgress(
    cmd: string,
    args: string[],
    opts: {
      basePct: number;
      maxPct: number;
      scope: 'setup' | 'generate';
      onProgress?: (ev: CoverArtProgressEvent) => void;
    }
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(cmd, args, {
        env: { ...process.env, PYTHONUTF8: '1', PYTHONUNBUFFERED: '1' },
        windowsHide: true,
      });
      let pct = opts.basePct;
      let tail = '';
      const onData = (buf: Buffer) => {
        const text = buf.toString('utf8');
        for (const line of text.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean)) {
          tail = line.slice(0, 160);
          const m = line.match(/^PROGRESS\s+(\d+)\s+(.+)$/);
          if (m) {
            const p = Number(m[1]);
            pct = Math.min(opts.maxPct, Math.max(pct, Math.round(opts.basePct + (p / 100) * (opts.maxPct - opts.basePct))));
            opts.onProgress?.({ scope: opts.scope, pct, message: m[2] });
          } else {
            pct = Math.min(opts.maxPct - 1, pct + 1);
            opts.onProgress?.({ scope: opts.scope, pct, message: tail });
          }
        }
      };
      child.stdout?.on('data', onData);
      child.stderr?.on('data', onData);
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(tail || `Processo terminato con codice ${code}`));
      });
    });
  }

  async setupLocalEngine(
    onProgress?: (ev: CoverArtProgressEvent) => void
  ): Promise<{ ok: boolean; status?: CoverArtLocalStatus; error?: string }> {
    try {
      const venvDir = this.getCoverVenvDir();
      let py = this.findCoverPython();

      if (!py) {
        onProgress?.({ scope: 'setup', pct: 8, message: 'Creazione ambiente Python per Cover Art (.venv-cover)...' });
        let baseCmd = 'python';
        let baseArgs: string[] = [];
        if (process.platform === 'win32') {
          try {
            execSync('py -3.11 --version', { stdio: 'ignore', timeout: 3000 });
            baseCmd = 'py';
            baseArgs = ['-3.11'];
          } catch {
            baseCmd = 'python';
          }
        }
        await this.runProcessProgress(baseCmd, [...baseArgs, '-m', 'venv', venvDir], {
          basePct: 8,
          maxPct: 18,
          scope: 'setup',
          onProgress,
        });
        py =
          process.platform === 'win32'
            ? path.join(venvDir, 'Scripts', 'python.exe')
            : path.join(venvDir, 'bin', 'python');
      }

      if (!this.hasDiffusersInstalled(py)) {
        onProgress?.({ scope: 'setup', pct: 20, message: 'Installazione PyTorch CUDA + Diffusers + Pillow...' });
        await this.runProcessProgress(
          py,
          ['-m', 'pip', 'install', 'torch', 'torchvision', '--index-url', 'https://download.pytorch.org/whl/cu128'],
          { basePct: 20, maxPct: 50, scope: 'setup', onProgress }
        );
        await this.runProcessProgress(
          py,
          ['-m', 'pip', 'install', 'diffusers>=0.32.0', 'transformers>=4.46.0', 'accelerate', 'safetensors', 'pillow'],
          { basePct: 50, maxPct: 72, scope: 'setup', onProgress }
        );
      }

      const script = findCoverScriptPath();
      if (!script) {
        return { ok: false, error: 'Script generate_cover_art.py non trovato.' };
      }

      onProgress?.({ scope: 'setup', pct: 74, message: 'Download & verifica modello SDXL-Turbo da Hugging Face...' });
      await this.runProcessProgress(py, [script, '--setup-only'], {
        basePct: 74,
        maxPct: 99,
        scope: 'setup',
        onProgress,
      });

      const status = this.getStatus();
      onProgress?.({
        scope: 'setup',
        pct: 100,
        completed: true,
        message: '✔ Generatore Cover Art Locale (SDXL-Turbo) installato e pronto!',
      });
      return { ok: true, status };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Errore setup Cover Art Locale',
      };
    }
  }

  private async saveImageBuffer(buf: Buffer, prefix: string): Promise<{ filePath: string; base64: string }> {
    const outDir = this.getOutputDir();
    await fs.promises.mkdir(outDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filePath = path.join(outDir, `CoverArt_${prefix}_${stamp}.png`);
    await fs.promises.writeFile(filePath, buf);
    return { filePath, base64: buf.toString('base64') };
  }

  async generateImage(
    payload: CoverArtGeneratePayload,
    onProgress?: (ev: CoverArtProgressEvent) => void
  ): Promise<CoverArtGenerateResult> {
    const startedAt = Date.now();
    const prompt = payload.prompt.trim();
    if (!prompt) {
      return { ok: false, error: 'Inserisci un prompt immagine valido.' };
    }

    try {
      const priv = this.readPrivateCloudSettings();
      if (payload.engine === 'cloudflare-flux') {
        const accountId =
          payload.cloudSettings?.cloudflareAccountId?.trim() || priv.cloudflareAccountId?.trim();
        const token =
          payload.cloudSettings?.cloudflareApiToken?.trim() || priv.cloudflareApiToken?.trim();
        if (!accountId || !token) {
          return {
            ok: false,
            error: 'Inserisci il tuo Cloudflare Account ID e API Token nelle impostazioni Cloud.',
          };
        }
        onProgress?.({ scope: 'generate', pct: 25, message: 'Generazione Cover Art su Cloudflare Workers AI (FLUX-1-Schnell)...' });
        const res = await fetch(buildCloudflareFluxUrl(accountId), {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt: prompt.slice(0, 2048),
            steps: Math.min(8, Math.max(1, Math.round(payload.steps || 6))),
          }),
        });

        if (!res.ok) {
          const errTxt = await res.text();
          return { ok: false, error: `Cloudflare AI HTTP ${res.status}: ${errTxt.slice(0, 200)}` };
        }

        const ct = (res.headers.get('content-type') || '').toLowerCase();
        let imgBuf: Buffer;
        if (ct.includes('application/json')) {
          const json = (await res.json()) as { result?: { image?: string }; errors?: Array<{ message?: string }> };
          const b64 = json.result?.image;
          if (!b64) {
            return { ok: false, error: json.errors?.[0]?.message || 'Risposta Cloudflare senza immagine.' };
          }
          imgBuf = Buffer.from(b64, 'base64');
        } else {
          imgBuf = Buffer.from(await res.arrayBuffer());
        }

        const saved = await this.saveImageBuffer(imgBuf, 'cf_flux');
        onProgress?.({ scope: 'generate', pct: 100, completed: true, message: 'Cover Art generata!' });
        return {
          ok: true,
          imageBase64: saved.base64,
          mimeType: 'image/png',
          filePath: saved.filePath,
          engineUsed: 'cloudflare-flux',
          elapsedMs: Date.now() - startedAt,
        };
      }

      if (payload.engine === 'huggingface-flux') {
        const hfToken = payload.cloudSettings?.huggingfaceToken?.trim();
        if (!hfToken) {
          return {
            ok: false,
            error: 'Inserisci il tuo Hugging Face Token personale nelle impostazioni Cloud.',
          };
        }
        onProgress?.({ scope: 'generate', pct: 25, message: 'Generazione Cover Art su Hugging Face (FLUX.1-schnell)...' });
        const res = await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${hfToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: prompt }),
        });
        if (!res.ok) {
          const errTxt = await res.text();
          return { ok: false, error: `Hugging Face HTTP ${res.status}: ${errTxt.slice(0, 200)}` };
        }
        const imgBuf = Buffer.from(await res.arrayBuffer());
        const saved = await this.saveImageBuffer(imgBuf, 'hf_flux');
        onProgress?.({ scope: 'generate', pct: 100, completed: true, message: 'Cover Art generata!' });
        return {
          ok: true,
          imageBase64: saved.base64,
          mimeType: 'image/png',
          filePath: saved.filePath,
          engineUsed: 'huggingface-flux',
          elapsedMs: Date.now() - startedAt,
        };
      }

      if (payload.engine === 'openai-compatible') {
        const endpoint = (payload.cloudSettings?.customEndpointUrl?.trim() || 'https://api.openai.com').replace(/\/$/, '');
        const apiKey = payload.cloudSettings?.customApiKey?.trim();
        const model = payload.cloudSettings?.customModel?.trim() || 'dall-e-3';
        if (!apiKey) {
          return { ok: false, error: 'Inserisci la tua API Key nelle impostazioni Cloud.' };
        }
        onProgress?.({ scope: 'generate', pct: 25, message: `Generazione Cover Art (${model})...` });
        const res = await fetch(`${endpoint}/v1/images/generations`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            prompt,
            size: '1024x1024',
            response_format: 'b64_json',
          }),
        });
        if (!res.ok) {
          const errTxt = await res.text();
          return { ok: false, error: `API Immagini HTTP ${res.status}: ${errTxt.slice(0, 200)}` };
        }
        const json = (await res.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
        let imgBuf: Buffer;
        if (json.data?.[0]?.b64_json) {
          imgBuf = Buffer.from(json.data[0].b64_json, 'base64');
        } else if (json.data?.[0]?.url) {
          const imgRes = await fetch(json.data[0].url);
          imgBuf = Buffer.from(await imgRes.arrayBuffer());
        } else {
          return { ok: false, error: 'Risposta API senza dati immagine.' };
        }
        const saved = await this.saveImageBuffer(imgBuf, 'cloud_api');
        onProgress?.({ scope: 'generate', pct: 100, completed: true, message: 'Cover Art generata!' });
        return {
          ok: true,
          imageBase64: saved.base64,
          mimeType: 'image/png',
          filePath: saved.filePath,
          engineUsed: 'openai-compatible',
          elapsedMs: Date.now() - startedAt,
        };
      }

      // Local GPU/CPU SDXL-Turbo (Unlimited)
      const py = this.findCoverPython();
      const script = findCoverScriptPath();
      if (!py || !this.hasDiffusersInstalled(py) || !script) {
        return {
          ok: false,
          error: 'Motore Locale Immagini non installato. Clicca "Installa SDXL-Turbo Locale" (oppure scegli un motore Cloud).',
        };
      }

      onProgress?.({ scope: 'generate', pct: 10, message: 'Libero VRAM GPU (Ollama/ACE-Step) per Cover Art locale...' });
      await this.aceStepManager.releaseOllamaVram(payload.activeOllamaModel);
      this.aceStepManager.stop();

      const outDir = this.getOutputDir();
      await fs.promises.mkdir(outDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const outPath = path.join(outDir, `CoverArt_local_${stamp}.png`);

      await this.runProcessProgress(
        py,
        [
          script,
          '--prompt',
          prompt,
          '--negative-prompt',
          payload.negativePrompt || 'blurry, lowres, watermark, text, distorted',
          '--output',
          outPath,
          '--width',
          String(payload.width || 768),
          '--height',
          String(payload.height || 768),
          '--steps',
          String(payload.steps || 4),
        ],
        { basePct: 15, maxPct: 98, scope: 'generate', onProgress }
      );

      const bytes = await fs.promises.readFile(outPath);
      onProgress?.({ scope: 'generate', pct: 100, completed: true, message: 'Cover Art locale generata!' });
      return {
        ok: true,
        imageBase64: bytes.toString('base64'),
        mimeType: 'image/png',
        filePath: outPath,
        engineUsed: 'local-sdxl',
        elapsedMs: Date.now() - startedAt,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Errore generazione Cover Art',
      };
    }
  }
}
