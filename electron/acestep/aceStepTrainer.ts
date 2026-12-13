import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync, spawn, type ChildProcess } from 'node:child_process';
import { app } from 'electron';
import type {
  AceStepDatasetSummary,
  AceStepTrainPayload,
  AceStepTrainResult,
  AceStepTrainerProgressEvent,
  AceStepTrainerStatus,
  WavTrackAnalysis,
} from '../../src/types/acestep.ts';
import type { AceStepManager } from './aceStepManager.ts';
import {
  analyzeTrackNode,
  collectAudioFilesRecursive,
  mergePythonAnalysis,
  writeSideStepDatasetFiles,
  type PythonTrackAnalysisResult,
} from './wavDatasetBuilder.ts';

const VARIANT_SUBDIR: Record<string, string> = {
  turbo: 'acestep-v15-turbo',
  base: 'acestep-v15-base',
  sft: 'acestep-v15-sft',
};

function sanitizeId(name: string): string {
  const clean = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || `custom_lora_${Date.now()}`;
}

function findScriptPath(relName: string): string | null {
  const candidates = [
    path.join(process.cwd(), 'scripts', relName),
    path.join(__dirname, '..', '..', 'scripts', relName),
    path.join(process.resourcesPath || '', 'scripts', relName),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

export class AceStepTrainerManager {
  private isRunning = false;
  private cancelled = false;
  private stage = 'idle';
  private progress = 0;
  private lastError: string | undefined;
  private activeChild: ChildProcess | null = null;
  private gpuCache: { name: string; vramMb: number } | null = null;

  constructor(private readonly aceStepManager: AceStepManager) {}

  getTrainerRootDir(): string {
    const workspaceAce = path.join(process.cwd(), 'acestep');
    if (fs.existsSync(workspaceAce)) {
      return path.join(workspaceAce, 'trainer');
    }
    try {
      return path.join(app.getPath('userData'), 'acestep', 'trainer');
    } catch {
      return path.join(os.tmpdir(), 'producer-electro-acestep', 'trainer');
    }
  }

  getSideStepDir(): string {
    return path.join(this.getTrainerRootDir(), 'Side-Step');
  }

  getVenvDir(): string {
    return path.join(this.getTrainerRootDir(), '.venv-sidestep');
  }

  getVenvPython(): string {
    return process.platform === 'win32'
      ? path.join(this.getVenvDir(), 'Scripts', 'python.exe')
      : path.join(this.getVenvDir(), 'bin', 'python');
  }

  getCheckpointsDir(): string {
    return path.join(this.getTrainerRootDir(), 'checkpoints');
  }

  getDatasetsDir(): string {
    return path.join(this.getTrainerRootDir(), 'datasets');
  }

  getRunsDir(): string {
    return path.join(this.getTrainerRootDir(), 'runs');
  }

  private hasSideStepRepo(): boolean {
    const dir = this.getSideStepDir();
    return fs.existsSync(path.join(dir, 'train.py')) && fs.existsSync(path.join(dir, 'sidestep_engine'));
  }

  private hasVenvReady(): boolean {
    return fs.existsSync(this.getVenvPython());
  }

  private hasCheckpointVariant(variant = 'turbo'): boolean {
    const ckptDir = this.getCheckpointsDir();
    const sub = VARIANT_SUBDIR[variant] || 'acestep-v15-turbo';
    const hasDit = fs.existsSync(path.join(ckptDir, sub));
    const hasVae = fs.existsSync(path.join(ckptDir, 'vae'));
    return hasDit && hasVae;
  }

  private findAnyCheckpointReady(): boolean {
    return (
      this.hasCheckpointVariant('turbo') ||
      this.hasCheckpointVariant('base') ||
      this.hasCheckpointVariant('sft')
    );
  }

  private findAnalysisPython(): { cmd: string; prefixArgs: string[] } | null {
    const venvPy = this.getVenvPython();
    if (fs.existsSync(venvPy)) return { cmd: venvPy, prefixArgs: [] };

    const qloraPy =
      process.platform === 'win32'
        ? path.join(process.cwd(), '.venv-qlora', 'Scripts', 'python.exe')
        : path.join(process.cwd(), '.venv-qlora', 'bin', 'python');
    if (fs.existsSync(qloraPy)) return { cmd: qloraPy, prefixArgs: [] };

    if (process.platform === 'win32') {
      try {
        execSync('py -3.11 --version', { stdio: 'ignore', timeout: 3000 });
        return { cmd: 'py', prefixArgs: ['-3.11'] };
      } catch {
        // fallback below
      }
    }

    for (const candidate of ['python', 'python3']) {
      try {
        execSync(`${candidate} --version`, { stdio: 'ignore', timeout: 3000 });
        return { cmd: candidate, prefixArgs: [] };
      } catch {
        // continue
      }
    }

    return null;
  }

  private detectGpuSummary(): { name: string; vramMb: number } {
    if (this.gpuCache) return this.gpuCache;
    try {
      const out = execSync(
        'nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits',
        { encoding: 'utf8', timeout: 4000, windowsHide: true }
      ).trim();
      const firstLine = out.split(/\r?\n/)[0] || '';
      const [name, mem] = firstLine.split(',').map((s) => s.trim());
      this.gpuCache = {
        name: name || 'NVIDIA CUDA GPU',
        vramMb: Number(mem) || 0,
      };
      return this.gpuCache;
    } catch {
      this.gpuCache = { name: 'CPU / No NVIDIA nvidia-smi', vramMb: 0 };
      return this.gpuCache;
    }
  }

  getStatus(): AceStepTrainerStatus {
    const gpu = this.detectGpuSummary();
    const py = this.findAnalysisPython();
    return {
      hasVenv: this.hasVenvReady(),
      hasSideStep: this.hasSideStepRepo(),
      hasHuggingFaceCheckpoint: this.findAnyCheckpointReady(),
      checkpointDir: this.getCheckpointsDir(),
      adaptersDir: this.aceStepManager.getAdaptersDir(),
      datasetDir: this.getDatasetsDir(),
      installedAdapters: this.aceStepManager.scanAdaptersOnDisk(),
      gpuDetected: gpu.name,
      vramTotalMb: gpu.vramMb,
      isRunning: this.isRunning,
      stage: this.stage,
      progress: this.progress,
      lastError: this.lastError,
      pythonPath: py ? `${py.cmd} ${py.prefixArgs.join(' ')}`.trim() : undefined,
    };
  }

  private killActiveProcess(): void {
    const child = this.activeChild;
    if (!child) return;
    try {
      if (process.platform === 'win32' && child.pid) {
        spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
          windowsHide: true,
          stdio: 'ignore',
        });
      } else {
        child.kill('SIGTERM');
      }
    } catch {
      // ignore
    }
    this.activeChild = null;
  }

  cancel(): { ok: boolean } {
    if (!this.isRunning) return { ok: false };
    this.cancelled = true;
    this.killActiveProcess();
    this.stage = 'cancelled';
    return { ok: true };
  }

  private runCommandLogged(
    cmd: string,
    args: string[],
    opts: {
      cwd?: string;
      env?: NodeJS.ProcessEnv;
      stage: string;
      basePct: number;
      maxPct: number;
      logStream?: fs.WriteStream;
      onProgress?: (ev: AceStepTrainerProgressEvent) => void;
    }
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.cancelled) {
        reject(new Error('Operazione annullata dall\'utente'));
        return;
      }

      const child = spawn(cmd, args, {
        cwd: opts.cwd || process.cwd(),
        env: { ...process.env, PYTHONUTF8: '1', PYTHONUNBUFFERED: '1', ...opts.env },
        windowsHide: true,
      });
      this.activeChild = child;

      let pct = opts.basePct;
      let tail = '';

      const handleChunk = (buf: Buffer) => {
        const text = buf.toString('utf8');
        opts.logStream?.write(text);
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        for (const line of lines) {
          tail = line.slice(0, 260);
          // Heuristic smooth progress climb on training steps/epochs
          const stepMatch = line.match(/(?:Epoch|Step|step|epoch)\s*[:=]?\s*(\d+)(?:\/(\d+))?/i);
          if (stepMatch && stepMatch[2]) {
            const cur = Number(stepMatch[1]);
            const tot = Math.max(1, Number(stepMatch[2]));
            pct = Math.min(opts.maxPct, Math.round(opts.basePct + (cur / tot) * (opts.maxPct - opts.basePct)));
          } else if (pct < opts.maxPct) {
            pct = Math.min(opts.maxPct, pct + 1);
          }

          this.stage = opts.stage;
          this.progress = pct;
          opts.onProgress?.({
            stage: opts.stage,
            progress: pct,
            message: tail,
            logLine: line,
          });
        }
      };

      child.stdout?.on('data', handleChunk);
      child.stderr?.on('data', handleChunk);

      child.on('error', (err) => {
        this.activeChild = null;
        reject(err);
      });

      child.on('close', (code) => {
        this.activeChild = null;
        if (this.cancelled) {
          reject(new Error('Operazione annullata dall\'utente'));
          return;
        }
        if (code === 0) {
          this.progress = opts.maxPct;
          resolve();
        } else {
          reject(new Error(`Comando terminato con codice ${code}: ${tail}`));
        }
      });
    });
  }

  async analyzeTracks(
    inputPaths: string[],
    options?: {
      triggerTag?: string;
      styleHint?: string;
      existingTracks?: WavTrackAnalysis[];
    },
    onProgress?: (ev: AceStepTrainerProgressEvent) => void
  ): Promise<AceStepDatasetSummary> {
    onProgress?.({
      stage: 'scan',
      progress: 5,
      message: 'Scansione ricorsiva cartelle e tracce audio senza limiti...',
    });

    const files = collectAudioFilesRecursive(inputPaths);
    const rootDir =
      inputPaths.length === 1 && fs.existsSync(inputPaths[0]) && fs.statSync(inputPaths[0]).isDirectory()
        ? inputPaths[0]
        : undefined;

    const existingMap = new Map<string, WavTrackAnalysis>();
    for (const tr of options?.existingTracks || []) {
      const k = process.platform === 'win32' ? tr.filePath.toLowerCase() : tr.filePath;
      existingMap.set(k, tr);
    }

    const analyzedMap = new Map<string, WavTrackAnalysis>(existingMap);
    const newlyFoundFiles: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const fp = files[i];
      const key = process.platform === 'win32' ? path.resolve(fp).toLowerCase() : path.resolve(fp);
      newlyFoundFiles.push(path.resolve(fp));
      try {
        const nodeTrack = analyzeTrackNode(fp, {
          rootDir,
          triggerTag: options?.triggerTag,
          styleHint: options?.styleHint,
        });
        analyzedMap.set(key, nodeTrack);
      } catch {
        // skip unreadable corrupted audio
      }
      if ((i + 1) % 25 === 0) {
        onProgress?.({
          stage: 'analyze_node',
          progress: Math.min(45, 10 + Math.round(((i + 1) / Math.max(1, files.length)) * 35)),
          message: `Lettura RIFF WAV / PCM: ${i + 1}/${files.length} tracce...`,
        });
        await new Promise((r) => setImmediate(r));
      }
    }

    const py = this.findAnalysisPython();
    const pyScript = findScriptPath('analyze_wav_dataset.py');

    if (py && pyScript && newlyFoundFiles.length > 0) {
      const tmpIn = path.join(os.tmpdir(), `pe-wav-in-${Date.now()}.json`);
      const tmpOut = path.join(os.tmpdir(), `pe-wav-out-${Date.now()}.json`);
      try {
        fs.writeFileSync(tmpIn, JSON.stringify({ files: newlyFoundFiles }), 'utf8');
        onProgress?.({
          stage: 'analyze_python',
          progress: 50,
          message: `Analisi spettrale FFT (BPM, Key/Scale, Spectral Centroid) su ${newlyFoundFiles.length} tracce...`,
        });

        await this.runPythonAnalysis(py.cmd, [...py.prefixArgs, pyScript, '--input-json', tmpIn, '--output', tmpOut], onProgress);

        if (fs.existsSync(tmpOut)) {
          const raw = JSON.parse(fs.readFileSync(tmpOut, 'utf8')) as {
            results?: PythonTrackAnalysisResult[];
          };
          for (const res of raw.results || []) {
            const key =
              process.platform === 'win32'
                ? path.resolve(res.filePath).toLowerCase()
                : path.resolve(res.filePath);
            const base = analyzedMap.get(key);
            if (base && res.ok) {
              analyzedMap.set(
                key,
                mergePythonAnalysis(base, res, {
                  triggerTag: options?.triggerTag,
                  styleHint: options?.styleHint,
                })
              );
            }
          }
        }
      } catch {
        // Node RIFF analysis already populated every track cleanly
      } finally {
        try {
          if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn);
          if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
        } catch {
          // ignore cleanup failure
        }
      }
    }

    const tracks = Array.from(analyzedMap.values()).sort((a, b) =>
      a.fileName.localeCompare(b.fileName)
    );
    const totalDurationSec = Number(
      tracks.reduce((sum, t) => sum + (Number.isFinite(t.durationSec) ? t.durationSec : 0), 0).toFixed(1)
    );

    onProgress?.({
      stage: 'ready',
      progress: 100,
      message: `Analisi completata: ${tracks.length} tracce pronte (${Math.round(totalDurationSec / 60)} min totali).`,
    });

    return {
      datasetDir: this.getDatasetsDir(),
      trackCount: tracks.length,
      totalDurationSec,
      tracks,
    };
  }

  private runPythonAnalysis(
    cmd: string,
    args: string[],
    onProgress?: (ev: AceStepTrainerProgressEvent) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(cmd, args, { windowsHide: true });
      child.stdout?.on('data', (buf: Buffer) => {
        const text = buf.toString('utf8');
        const m = text.match(/PROGRESS\s+(\d+)\/(\d+)/);
        if (m) {
          const cur = Number(m[1]);
          const tot = Math.max(1, Number(m[2]));
          onProgress?.({
            stage: 'analyze_python',
            progress: 50 + Math.round((cur / tot) * 45),
            message: `Estrazione BPM / Key Chroma FFT: ${cur}/${tot} tracce...`,
          });
        }
      });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Analyzer exit code ${code}`));
      });
    });
  }

  async exportDatasetOnly(
    tracks: WavTrackAnalysis[],
    options: { datasetName: string; triggerTag?: string; styleHint?: string }
  ): Promise<AceStepDatasetSummary> {
    if (!tracks.length) {
      throw new Error('Nessuna traccia caricata per costruire il dataset.');
    }
    const safeName = sanitizeId(options.datasetName);
    const targetDir = path.join(this.getDatasetsDir(), safeName);
    const written = writeSideStepDatasetFiles(tracks, targetDir, {
      datasetName: safeName,
      triggerTag: options.triggerTag,
      styleHint: options.styleHint,
      linkOrCopyAudio: true,
    });

    const totalDurationSec = Number(
      tracks.reduce((sum, t) => sum + (Number.isFinite(t.durationSec) ? t.durationSec : 0), 0).toFixed(1)
    );
    return {
      datasetDir: written.datasetDir,
      datasetJsonPath: written.datasetJsonPath,
      trackCount: written.sampleCount,
      totalDurationSec,
      tracks,
    };
  }

  private async ensureSideStepEnvironment(
    logStream: fs.WriteStream,
    onProgress?: (ev: AceStepTrainerProgressEvent) => void
  ): Promise<void> {
    const rootDir = this.getTrainerRootDir();
    const repoDir = this.getSideStepDir();
    fs.mkdirSync(rootDir, { recursive: true });

    if (!this.hasSideStepRepo()) {
      onProgress?.({
        stage: 'env_setup',
        progress: 24,
        message: 'Download motore di addestramento Side-Step (koda-dernet/Side-Step)...',
      });
      if (fs.existsSync(repoDir)) {
        fs.rmSync(repoDir, { recursive: true, force: true });
      }
      await this.runCommandLogged(
        'git',
        ['clone', '--depth', '1', 'https://github.com/koda-dernet/Side-Step.git', repoDir],
        { cwd: rootDir, stage: 'env_setup', basePct: 24, maxPct: 28, logStream, onProgress }
      );
    }

    if (!this.hasVenvReady()) {
      onProgress?.({
        stage: 'env_setup',
        progress: 29,
        message: 'Creazione ambiente Python isolato (.venv-sidestep) con PyTorch CUDA 12.8...',
      });

      let basePy = 'python';
      let baseArgs: string[] = [];
      if (process.platform === 'win32') {
        try {
          execSync('py -3.11 --version', { stdio: 'ignore', timeout: 3000 });
          basePy = 'py';
          baseArgs = ['-3.11'];
        } catch {
          basePy = 'python';
        }
      }

      await this.runCommandLogged(basePy, [...baseArgs, '-m', 'venv', this.getVenvDir()], {
        cwd: rootDir,
        stage: 'env_setup',
        basePct: 29,
        maxPct: 31,
        logStream,
        onProgress,
      });

      const venvPy = this.getVenvPython();
      await this.runCommandLogged(venvPy, ['-m', 'pip', 'install', '--upgrade', 'pip', 'setuptools', 'wheel'], {
        cwd: repoDir,
        stage: 'env_setup',
        basePct: 31,
        maxPct: 33,
        logStream,
        onProgress,
      });

      await this.runCommandLogged(
        venvPy,
        [
          '-m',
          'pip',
          'install',
          'torch==2.7.1+cu128',
          'torchaudio==2.7.1+cu128',
          'torchvision==0.22.1+cu128',
          '--index-url',
          'https://download.pytorch.org/whl/cu128',
        ],
        { cwd: repoDir, stage: 'env_setup', basePct: 33, maxPct: 38, logStream, onProgress }
      );

      await this.runCommandLogged(
        venvPy,
        [
          '-m',
          'pip',
          'install',
          '-r',
          path.join(repoDir, 'requirements.txt'),
          'huggingface_hub>=0.27.0',
        ],
        { cwd: repoDir, stage: 'env_setup', basePct: 38, maxPct: 44, logStream, onProgress }
      );
    }
  }

  private async ensureHuggingFaceCheckpoint(
    variant: string,
    logStream: fs.WriteStream,
    onProgress?: (ev: AceStepTrainerProgressEvent) => void
  ): Promise<void> {
    const ckptDir = this.getCheckpointsDir();
    fs.mkdirSync(ckptDir, { recursive: true });
    if (this.hasCheckpointVariant(variant)) return;

    const variantDir = VARIANT_SUBDIR[variant] || 'acestep-v15-turbo';
    const venvPy = this.getVenvPython();

    onProgress?.({
      stage: 'checkpoint',
      progress: 46,
      message: `Download pesi PyTorch ACE-Step (${variantDir} + VAE + Qwen) da Hugging Face...`,
    });

    const dlScript = [
      'import os',
      'from huggingface_hub import snapshot_download',
      `ckpt = r"${ckptDir.replace(/\\/g, '\\\\')}"`,
      `patterns = ["${variantDir}/*", "vae/*", "Qwen3-Embedding-0.6B/*", "*.json", "*.txt"]`,
      'snapshot_download(repo_id="ACE-Step/Ace-Step1.5", local_dir=ckpt, allow_patterns=patterns)',
      'print("HF_CHECKPOINT_READY", flush=True)',
    ].join('\n');

    await this.runCommandLogged(venvPy, ['-c', dlScript], {
      cwd: this.getSideStepDir(),
      stage: 'checkpoint',
      basePct: 46,
      maxPct: 58,
      logStream,
      onProgress,
    });
  }

  private findTrainedAdapterSource(runOutputDir: string): string | null {
    const preferred = [
      path.join(runOutputDir, 'final'),
      path.join(runOutputDir, 'best'),
    ];
    for (const dir of preferred) {
      if (
        fs.existsSync(dir) &&
        (fs.existsSync(path.join(dir, 'adapter_config.json')) ||
          fs.readdirSync(dir).some((f) => f.endsWith('.safetensors')))
      ) {
        return dir;
      }
    }

    if (!fs.existsSync(runOutputDir)) return null;
    const stack = [runOutputDir];
    const epochDirs: Array<{ dir: string; mtime: number }> = [];
    while (stack.length) {
      const cur = stack.pop()!;
      for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          const full = path.join(cur, entry.name);
          if (
            fs.existsSync(path.join(full, 'adapter_config.json')) ||
            fs.readdirSync(full).some((f) => f.endsWith('.safetensors'))
          ) {
            epochDirs.push({ dir: full, mtime: fs.statSync(full).mtimeMs });
          } else {
            stack.push(full);
          }
        }
      }
    }
    epochDirs.sort((a, b) => b.mtime - a.mtime);
    return epochDirs[0]?.dir || null;
  }

  async startOneClickTrain(
    payload: AceStepTrainPayload,
    onProgress?: (ev: AceStepTrainerProgressEvent) => void
  ): Promise<AceStepTrainResult> {
    if (this.isRunning) {
      throw new Error('Un addestramento audio LoRA e gia in corso.');
    }
    if (!payload.tracks || payload.tracks.length === 0) {
      throw new Error('Carica almeno 1 traccia WAV/audio prima di avviare il training.');
    }

    const startedAt = Date.now();
    this.isRunning = true;
    this.cancelled = false;
    this.lastError = undefined;
    this.stage = 'preparing';
    this.progress = 2;

    const safeName = sanitizeId(payload.adapterName);
    const datasetTargetDir = payload.datasetDir
      ? path.resolve(payload.datasetDir)
      : path.join(this.getDatasetsDir(), safeName);
    const tensorsDir = path.join(datasetTargetDir, '_tensors');
    const runOutputDir = path.join(this.getRunsDir(), safeName);
    fs.mkdirSync(runOutputDir, { recursive: true });

    const logPath = path.join(runOutputDir, 'train.log');
    const logStream = fs.createWriteStream(logPath, { flags: 'a', encoding: 'utf8' });

    try {
      // Step 1: Release GPU VRAM (Ollama + ace-server)
      this.stage = 'vram_cleanup';
      this.progress = 5;
      onProgress?.({
        stage: 'vram_cleanup',
        progress: 5,
        message: 'Liberazione VRAM GPU (stop Ollama e ace-server) per RTX 4060 8GB...',
      });
      await this.aceStepManager.releaseOllamaVram(payload.activeOllamaModel);
      this.aceStepManager.stop();
      await new Promise((r) => setTimeout(r, 400));

      // Step 2: Materialize unlimited tracks -> .txt sidecars + dataset.json
      this.stage = 'dataset';
      this.progress = 14;
      onProgress?.({
        stage: 'dataset',
        progress: 14,
        message: `Generazione dataset illimitato (${payload.tracks.length} tracce) + sidecar .txt + dataset.json...`,
      });
      const written = writeSideStepDatasetFiles(payload.tracks, datasetTargetDir, {
        datasetName: safeName,
        triggerTag: payload.triggerTag,
        styleHint: payload.styleHint,
        linkOrCopyAudio: true,
      });

      // Step 3: Ensure Side-Step + Python CUDA venv
      await this.ensureSideStepEnvironment(logStream, onProgress);

      // Step 4: Ensure PyTorch checkpoint on disk
      await this.ensureHuggingFaceCheckpoint(payload.modelVariant || 'turbo', logStream, onProgress);

      const venvPy = this.getVenvPython();
      const repoDir = this.getSideStepDir();
      const trainEntry = path.join(repoDir, 'train.py');
      const ckptDir = this.getCheckpointsDir();
      const variant = payload.modelVariant || 'turbo';

      // Step 5: Preprocess WAV -> encoded .pt latent tensors
      this.stage = 'preprocess';
      this.progress = 60;
      onProgress?.({
        stage: 'preprocess',
        progress: 60,
        message: `Preprocessing audio -> tensori latenti VAE (${payload.tracks.length} tracce)...`,
      });
      fs.mkdirSync(tensorsDir, { recursive: true });
      await this.runCommandLogged(
        venvPy,
        [
          trainEntry,
          '--plain',
          '--yes',
          'preprocess',
          '--checkpoint-dir',
          ckptDir,
          '--model',
          variant,
          '--dataset-json',
          written.datasetJsonPath,
          '--output',
          tensorsDir,
          '--max-duration',
          String(payload.maxDurationSec || 0),
          '--normalize',
          payload.normalizeMode || 'peak',
          '--target-lufs',
          String(payload.targetLufs || -14),
        ],
        { cwd: repoDir, stage: 'preprocess', basePct: 60, maxPct: 72, logStream, onProgress }
      );

      // Step 6: Optional PP++ Fisher sensitivity pass for LoRA/DoRA
      if (
        payload.runAnalyzePass &&
        (payload.adapterType === 'lora' || payload.adapterType === 'dora')
      ) {
        this.stage = 'analyze';
        this.progress = 73;
        onProgress?.({
          stage: 'analyze',
          progress: 73,
          message: 'Analisi spettrale Fisher PP++ per allocazione ottimale rank LoRA...',
        });
        await this.runCommandLogged(
          venvPy,
          [
            trainEntry,
            '--plain',
            '--yes',
            'analyze',
            '--checkpoint-dir',
            ckptDir,
            '--model',
            variant,
            '--dataset-dir',
            tensorsDir,
            '--rank',
            String(payload.loraRank || 64),
          ],
          { cwd: repoDir, stage: 'analyze', basePct: 73, maxPct: 76, logStream, onProgress }
        );
      }

      // Step 7: Autonomous Training (RTX 4060 8 GB safe settings)
      this.stage = 'train';
      this.progress = 77;
      onProgress?.({
        stage: 'train',
        progress: 77,
        message: `Addestramento ${payload.adapterType.toUpperCase()} (${payload.epochs} epochs, lr=${payload.learningRate}) su GPU...`,
      });

      const trainArgs: string[] = [
        trainEntry,
        '--plain',
        '--yes',
        'train',
        '--checkpoint-dir',
        ckptDir,
        '--model',
        variant,
        '--dataset-dir',
        tensorsDir,
        '--output-dir',
        runOutputDir,
        '--run-name',
        safeName,
        '--adapter',
        payload.adapterType || 'lora',
        '--epochs',
        String(Math.max(1, payload.epochs || 200)),
        '--lr',
        String(payload.learningRate || 3e-4),
        '--batch-size',
        '1',
        '--gradient-accumulation',
        '4',
        '--save-every',
        '50',
        '--log-every',
        '10',
      ];

      const rank = Math.max(8, payload.loraRank || 64);
      if (payload.adapterType === 'lokr') {
        trainArgs.push('--lokr-linear-dim', String(rank), '--lokr-linear-alpha', String(rank * 2));
      } else if (payload.adapterType === 'loha') {
        trainArgs.push('--loha-linear-dim', String(rank), '--loha-linear-alpha', String(rank * 2));
      } else {
        trainArgs.push('--rank', String(rank), '--alpha', String(rank * 2));
      }

      if (payload.lowVram8Gb) {
        trainArgs.push(
          '--gradient-checkpointing',
          '--offload-encoder',
          '--optimizer-type',
          'adamw8bit',
          '--chunk-duration',
          '60',
          '--num-workers',
          '0',
          '--no-persistent-workers'
        );
      }

      await this.runCommandLogged(venvPy, trainArgs, {
        cwd: repoDir,
        stage: 'train',
        basePct: 77,
        maxPct: 95,
        logStream,
        onProgress,
      });

      // Step 8: Install trained adapter into acestep/adapters/<safeName> and restart ace-server
      this.stage = 'install_adapter';
      this.progress = 96;
      onProgress?.({
        stage: 'install_adapter',
        progress: 96,
        message: 'Installazione adapter LoRA in Producer Electro e riavvio ACE-Step Server...',
      });

      const srcAdapterDir = this.findTrainedAdapterSource(runOutputDir);
      if (!srcAdapterDir) {
        throw new Error(`Addestramento terminato ma nessun file adapter trovato in ${runOutputDir}`);
      }

      const adaptersRoot = this.aceStepManager.getAdaptersDir();
      const destAdapterDir = path.join(adaptersRoot, safeName);
      fs.mkdirSync(destAdapterDir, { recursive: true });
      fs.cpSync(srcAdapterDir, destAdapterDir, { recursive: true, force: true });

      const statusAfter = await this.aceStepManager.getStatus();
      if (statusAfter.binaryFound) {
        await this.aceStepManager.restart();
      }

      this.stage = 'completed';
      this.progress = 100;
      const elapsedMs = Date.now() - startedAt;
      onProgress?.({
        stage: 'completed',
        progress: 100,
        message: `Modello LoRA "${safeName}" addestrato e pronto in ace-server!`,
      });

      return {
        ok: true,
        adapterName: safeName,
        adapterPath: destAdapterDir,
        datasetDir: written.datasetDir,
        trackCount: written.sampleCount,
        elapsedMs,
        message: `Adapter "${safeName}" addestrato su ${written.sampleCount} tracce e caricato in acestep/adapters/.`,
        logPath,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      this.stage = this.cancelled ? 'cancelled' : 'error';
      onProgress?.({
        stage: this.stage,
        progress: this.progress,
        message: msg,
      });
      return {
        ok: false,
        adapterName: safeName,
        datasetDir: datasetTargetDir,
        trackCount: payload.tracks.length,
        elapsedMs: Date.now() - startedAt,
        message: msg,
        logPath,
      };
    } finally {
      logStream.end();
      this.isRunning = false;
      this.activeChild = null;
    }
  }
}
