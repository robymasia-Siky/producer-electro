import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { OllamaManager } from './ollama/ollamaManager';
import { LocalLlmClient } from './ollama/localLlmClient';
import { AceStepManager, type AceStepModelBundle } from './acestep/aceStepManager';
import { AceFlashManager } from './acestep/aceFlashManager';
import { AceStepTrainerManager } from './acestep/aceStepTrainer';
import { CoverArtManager } from './cover/coverArtManager';
import type {
  AceFlashGeneratePayload,
  AceStepGeneratePayload,
  AceStepTrainPayload,
  WavTrackAnalysis,
} from '../src/types/acestep';
import type { CoverArtGeneratePayload } from '../src/types/coverArt';
import { openSunoBridge, type SunoBridgePayload } from './suno/sunoBridge';
import { closeSplashWindow, createSplashWindow, updateSplashProgress } from './splash';
import {
  executeAbletonChatPlan,
  getAbletonStatus,
  importAceStepWavToAbleton,
  installAbletonRemoteScript,
  sendAbletonCommand,
  syncProjectToAbleton,
  type AbletonChatTrackPlan,
} from './ableton/abletonBridge';
import type { ProducerChatMessage } from './ollama/localLlmClient';
import { synthesizeNeuralSpeech } from './tts/neuralTts';
import type { LearnedExample, ProducerConfig } from '../src/types/producer';

const ollamaManager = new OllamaManager();
const llmClient = new LocalLlmClient();
const aceStepManager = new AceStepManager();
const aceFlashManager = new AceFlashManager(aceStepManager);
const aceStepTrainer = new AceStepTrainerManager(aceStepManager);
const coverArtManager = new CoverArtManager(aceStepManager);

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');
  const splashStartedAt = Date.now();
  createSplashWindow();
  updateSplashProgress(20, 'Inizializzazione Studio Rack...');

  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1220,
    minHeight: 760,
    backgroundColor: '#08090C',
    title: 'Producer Electro — Electronic AI Prompt Architect',
    frame: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  setTimeout(() => updateSplashProgress(48, 'Caricamento Catalogo & Producer DNA...'), 280);
  void ollamaManager.getStatus().then((status) => {
    updateSplashProgress(
      78,
      status.running ? 'Motore AI Locale connesso (Ollama)' : 'Avvio ambiente Studio & Sound Engineer...'
    );
  }).catch(() => {
    updateSplashProgress(78, 'Avvio ambiente Studio & Sound Engineer...');
  });

  let revealed = false;
  const revealMainWindow = () => {
    if (revealed || !mainWindow || mainWindow.isDestroyed()) return;
    revealed = true;
    updateSplashProgress(100, 'Studio Pronto');
    const elapsed = Date.now() - splashStartedAt;
    const remaining = Math.max(0, 1250 - elapsed);
    setTimeout(() => {
      closeSplashWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
        mainWindow.focus();
      }
    }, remaining);
  };

  mainWindow.once('ready-to-show', revealMainWindow);
  setTimeout(revealMainWindow, 5000);

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else if (!app.isPackaged && process.env.NODE_ENV !== 'production') {
    mainWindow.loadURL('http://127.0.0.1:5173').catch(() => {
      mainWindow?.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    closeSplashWindow();
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('will-quit', () => {
  aceStepTrainer.cancel();
  aceStepManager.stop();
  void aceFlashManager.stop();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('app:get-version', () => app.getVersion());

ipcMain.handle(
  'app:export-file',
  async (
    _event,
    payload: { defaultName: string; content: string; filters?: { name: string; extensions: string[] }[] }
  ) => {
    const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
    const result = await dialog.showSaveDialog(win ?? undefined!, {
      defaultPath: payload.defaultName,
      filters: payload.filters ?? [
        { name: 'Text / Markdown / JSON', extensions: ['txt', 'md', 'json'] },
      ],
    });

    if (result.canceled || !result.filePath) {
      return { saved: false };
    }

    await fs.writeFile(result.filePath, payload.content, 'utf8');
    return { saved: true, filePath: result.filePath };
  }
);

ipcMain.handle('window:minimize', () => {
  mainWindow?.minimize();
});
ipcMain.handle('window:maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  }
  mainWindow.maximize();
  return true;
});
ipcMain.handle('window:close', () => {
  mainWindow?.close();
});
ipcMain.handle('window:is-maximized', () => mainWindow?.isMaximized() ?? false);
ipcMain.handle('app:reload', () => {
  const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
  if (win && !win.isDestroyed()) {
    win.webContents.reloadIgnoringCache();
    return { ok: true };
  }
  return { ok: false };
});

ipcMain.handle('ollama:status', () => ollamaManager.getStatus());
ipcMain.handle('ollama:start', () => ollamaManager.start());
ipcMain.handle('ollama:models', () => ollamaManager.listModels());
ipcMain.handle('ollama:pull', (_event, modelName: string) =>
  ollamaManager.pullModel(modelName)
);
ipcMain.handle(
  'ollama:create-pro',
  (
    _event,
    payload: { baseModel: string; goldExamples: LearnedExample[] }
  ) => ollamaManager.createProModel(payload.baseModel, payload.goldExamples)
);
ipcMain.handle('ollama:install-pro-release', () => {
  const storageDir = path.join(app.getPath('userData'), 'models');
  return ollamaManager.installProducerAiProFromRelease(storageDir, (pct, message) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('ollama:pro-install-progress', { pct, message });
    }
  });
});
ipcMain.handle(
  'ollama:generate',
  (
    _event,
    payload: ProducerConfig | { config: ProducerConfig; goldExamples?: LearnedExample[] }
  ) => {
    if ('config' in payload) {
      return llmClient.generatePrompt(payload.config, payload.goldExamples ?? []);
    }
    return llmClient.generatePrompt(payload);
  }
);
ipcMain.handle(
  'ollama:sparks',
  (
    _event,
    payload:
      | ProducerConfig
      | { config: ProducerConfig; goldExamples?: LearnedExample[]; avoidConcepts?: string[] }
  ) =>
    'config' in payload
      ? llmClient.generateConceptSparks(
          payload.config,
          payload.goldExamples ?? [],
          payload.avoidConcepts ?? []
        )
      : llmClient.generateConceptSparks(payload)
);
ipcMain.handle(
  'ollama:lyric-sparks',
  (
    _event,
    payload: ProducerConfig | { config: ProducerConfig; goldExamples?: LearnedExample[] }
  ) =>
    'config' in payload
      ? llmClient.generateLyricSparks(payload.config, payload.goldExamples ?? [])
      : llmClient.generateLyricSparks(payload)
);
ipcMain.handle('ollama:suggest-instruments', (_event, config: ProducerConfig) =>
  llmClient.suggestInstruments(config)
);
ipcMain.handle(
  'ollama:sonic-dna',
  (_event, payload: { query: string; config: ProducerConfig }) =>
    llmClient.translateSonicDna(payload.query, payload.config)
);
ipcMain.handle('suno:open-bridge', (_event, payload: SunoBridgePayload) =>
  openSunoBridge(payload, mainWindow)
);
ipcMain.handle('ableton:status', () => getAbletonStatus());
ipcMain.handle(
  'ableton:sync',
  (
    _event,
    payload: {
      config: ProducerConfig;
      includeMidi: boolean;
      includeNativeMixChain: boolean;
      stemNames?: string[];
    }
  ) =>
    syncProjectToAbleton(payload.config, {
      includeMidi: payload.includeMidi,
      includeNativeMixChain: payload.includeNativeMixChain,
      stemNames: payload.stemNames,
    })
);
ipcMain.handle('ableton:install-script', () =>
  installAbletonRemoteScript(app.isPackaged ? process.resourcesPath : app.getAppPath())
);
ipcMain.handle('ableton:play', (_event, playing: boolean) =>
  sendAbletonCommand(playing ? 'start_playback' : 'stop_playback')
);
ipcMain.handle(
  'ableton:execute-chat',
  (_event, payload: { plans: AbletonChatTrackPlan[]; config: ProducerConfig }) =>
    executeAbletonChatPlan(payload.plans, payload.config)
);
ipcMain.handle(
  'ableton:import-wav',
  (
    _event,
    payload: {
      filePath: string;
      trackTitle: string;
      config: ProducerConfig;
      includeCompanionMidi?: boolean;
      includeNativeMixChain?: boolean;
    }
  ) => importAceStepWavToAbleton(payload)
);
ipcMain.handle(
  'ollama:chat',
  (
    _event,
    payload: {
      messages: ProducerChatMessage[];
      config: ProducerConfig;
      abletonConnected: boolean;
      engineerLessons?: Array<{
        id: string;
        vote: 'up' | 'down';
        subGenre: string;
        bpm: number;
        lesson: string;
        createdAt: string;
      }>;
    }
  ) =>
    llmClient.chatWithProducer(
      payload.messages,
      payload.config,
      payload.abletonConnected,
      payload.engineerLessons ?? []
    )
);
ipcMain.handle(
  'tts:speak',
  (_event, payload: { text: string; voice?: string }) =>
    synthesizeNeuralSpeech(payload.text, payload.voice)
);

ipcMain.handle('acestep:status', () => aceStepManager.getStatus());
ipcMain.handle('acestep:start', () => aceStepManager.start());
ipcMain.handle('acestep:stop', () => {
  aceStepManager.stop();
  return aceStepManager.getStatus();
});
ipcMain.handle('acestep:cancel', () => aceStepManager.cancelCurrentJob());
ipcMain.handle('acestep:generate', (_event, payload: AceStepGeneratePayload) =>
  aceStepManager.generateAudio(payload, (ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep:progress', ev);
    }
  })
);
ipcMain.handle('acestep:download-models', (_event, bundle: AceStepModelBundle) =>
  aceStepManager.downloadModels(bundle, (ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep:progress', ev);
    }
  })
);
ipcMain.handle('acestep:setup-engine', () =>
  aceStepManager.setupEngine((ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep:progress', ev);
    }
  })
);
ipcMain.handle('acestep:install-all', (_event, includeBase?: boolean) =>
  aceStepManager.installAllRequired(Boolean(includeBase), (ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep:progress', ev);
    }
  })
);
ipcMain.handle('aceflash:status', () => aceFlashManager.getStatus());
ipcMain.handle('aceflash:install', () =>
  aceFlashManager.installFlash((ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep:progress', ev);
    }
  })
);
ipcMain.handle('aceflash:start', () =>
  aceFlashManager.start((ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep:progress', ev);
    }
  })
);
ipcMain.handle('aceflash:stop', () => aceFlashManager.stop());
ipcMain.handle('aceflash:cancel', () => aceFlashManager.cancelCurrentJob());
ipcMain.handle('aceflash:generate', (_event, payload: AceFlashGeneratePayload) =>
  aceFlashManager.generateAudio(payload, (ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep:progress', ev);
    }
  })
);
ipcMain.handle('acestep:pick-audio', async () => {
  const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
  const res = await dialog.showOpenDialog(win ?? undefined!, {
    properties: ['openFile'],
    filters: [{ name: 'Audio Files (WAV / MP3)', extensions: ['wav', 'mp3', 'flac'] }],
  });
  if (res.canceled || res.filePaths.length === 0) return { canceled: true };
  return { canceled: false, filePath: res.filePaths[0] };
});
ipcMain.handle('acestep:pick-output-dir', async () => {
  const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
  const res = await dialog.showOpenDialog(win ?? undefined!, {
    properties: ['openDirectory', 'createDirectory'],
    defaultPath: aceStepManager.getOutputDir(),
  });
  if (res.canceled || res.filePaths.length === 0) return { canceled: true };
  aceStepManager.setOutputDir(res.filePaths[0]);
  return { canceled: false, dirPath: res.filePaths[0] };
});
ipcMain.handle('acestep:open-output-dir', async (_event, filePath?: string) => {
  if (filePath) {
    shell.showItemInFolder(filePath);
    return { ok: true };
  }
  const dir = aceStepManager.getOutputDir();
  await fs.mkdir(dir, { recursive: true });
  await shell.openPath(dir);
  return { ok: true, dir };
});
ipcMain.handle('acestep:save-wav-as', async (_event, sourcePath: string) => {
  const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
  const res = await dialog.showSaveDialog(win ?? undefined!, {
    defaultPath: path.basename(sourcePath),
    filters: [{ name: 'Waveform Audio (.wav)', extensions: ['wav'] }],
  });
  if (res.canceled || !res.filePath) return { saved: false };
  await fs.copyFile(sourcePath, res.filePath);
  return { saved: true, filePath: res.filePath };
});

ipcMain.handle('acestep-trainer:status', () => aceStepTrainer.getStatus());
ipcMain.handle('acestep-trainer:pick-files', async () => {
  const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
  const res = await dialog.showOpenDialog(win ?? undefined!, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      {
        name: 'Audio Tracks (WAV / FLAC / MP3 / OGG / AIFF)',
        extensions: ['wav', 'flac', 'mp3', 'ogg', 'm4a', 'aiff', 'aif'],
      },
    ],
  });
  if (res.canceled || res.filePaths.length === 0) return { canceled: true, filePaths: [] };
  return { canceled: false, filePaths: res.filePaths };
});
ipcMain.handle('acestep-trainer:pick-folder', async () => {
  const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
  const res = await dialog.showOpenDialog(win ?? undefined!, {
    properties: ['openDirectory'],
  });
  if (res.canceled || res.filePaths.length === 0) return { canceled: true };
  return { canceled: false, dirPath: res.filePaths[0] };
});
ipcMain.handle(
  'acestep-trainer:analyze-tracks',
  (
    _event,
    payload: {
      inputPaths: string[];
      triggerTag?: string;
      styleHint?: string;
      existingTracks?: WavTrackAnalysis[];
    }
  ) =>
    aceStepTrainer.analyzeTracks(
      payload.inputPaths,
      {
        triggerTag: payload.triggerTag,
        styleHint: payload.styleHint,
        existingTracks: payload.existingTracks,
      },
      (ev) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('acestep-trainer:progress', ev);
        }
      }
    )
);
ipcMain.handle(
  'acestep-trainer:export-dataset',
  (
    _event,
    payload: {
      tracks: WavTrackAnalysis[];
      datasetName: string;
      triggerTag?: string;
      styleHint?: string;
    }
  ) =>
    aceStepTrainer.exportDatasetOnly(payload.tracks, {
      datasetName: payload.datasetName,
      triggerTag: payload.triggerTag,
      styleHint: payload.styleHint,
    })
);
ipcMain.handle('acestep-trainer:start-train', (_event, payload: AceStepTrainPayload) =>
  aceStepTrainer.startOneClickTrain(payload, (ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('acestep-trainer:progress', ev);
    }
  })
);
ipcMain.handle('acestep-trainer:cancel', () => aceStepTrainer.cancel());
ipcMain.handle(
  'acestep-trainer:open-dir',
  async (_event, kind: 'datasets' | 'adapters' | 'runs') => {
    const dir =
      kind === 'adapters'
        ? aceStepManager.getAdaptersDir()
        : kind === 'runs'
        ? aceStepTrainer.getRunsDir()
        : aceStepTrainer.getDatasetsDir();
    await fs.mkdir(dir, { recursive: true });
    await shell.openPath(dir);
    return { ok: true, dir };
  }
);

ipcMain.handle('cover:status', () => coverArtManager.getStatus());
ipcMain.handle('cover:setup-local', () =>
  coverArtManager.setupLocalEngine((ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('cover:progress', ev);
    }
  })
);
ipcMain.handle('cover:generate', (_event, payload: CoverArtGeneratePayload) =>
  coverArtManager.generateImage(payload, (ev) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('cover:progress', ev);
    }
  })
);
ipcMain.handle('cover:save-as', async (_event, sourcePath: string) => {
  const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
  const res = await dialog.showSaveDialog(win ?? undefined!, {
    defaultPath: path.basename(sourcePath),
    filters: [{ name: 'PNG Image (.png)', extensions: ['png'] }],
  });
  if (res.canceled || !res.filePath) return { saved: false };
  await fs.copyFile(sourcePath, res.filePath);
  return { saved: true, filePath: res.filePath };
});
ipcMain.handle('cover:open-dir', async () => {
  const dir = coverArtManager.getOutputDir();
  await fs.mkdir(dir, { recursive: true });
  await shell.openPath(dir);
  return { ok: true, dir };
});
