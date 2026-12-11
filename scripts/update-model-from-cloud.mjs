import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const rootDir = process.cwd();
const envPath = path.join(rootDir, '.env');

function loadEnv(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    vars[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return vars;
}

async function main() {
  const env = loadEnv(envPath);
  const apiUrl = (env.COMMUNITY_API_URL || 'https://producer-electro-community.robymasia-studio.workers.dev').replace(/\/$/, '');
  const token = env.ADMIN_EXPORT_TOKEN;

  if (!token) {
    console.error('[ERRORE] ADMIN_EXPORT_TOKEN mancante in .env');
    process.exit(1);
  }

  console.log(`[1/3] Scarico dataset aggiornato da ${apiUrl}/export-jsonl ...`);
  const res = await fetch(`${apiUrl}/export-jsonl`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    console.error(`[ERRORE] Download fallito: HTTP ${res.status} ${await res.text()}`);
    process.exit(1);
  }

  const jsonlText = (await res.text()).trim();
  const lines = jsonlText ? jsonlText.split(/\r?\n/).filter(Boolean) : [];

  const datasetDir = path.join(rootDir, 'dataset');
  fs.mkdirSync(datasetDir, { recursive: true });
  const outFile = path.join(datasetDir, 'community-dataset.jsonl');
  fs.writeFileSync(outFile, jsonlText, 'utf8');
  console.log(`[OK] Salvati ${lines.length} esempi in dataset/community-dataset.jsonl`);

  const topExamples = lines
    .slice(0, 8)
    .map((line, idx) => {
      try {
        const row = JSON.parse(line);
        const userMsg = row.messages?.find((m) => m.role === 'user')?.content || '';
        const assistantMsg = row.messages?.find((m) => m.role === 'assistant')?.content || '';
        return `Community Example ${idx + 1}:\nInput: ${userMsg}\nOutput: ${assistantMsg.slice(0, 500)}`;
      } catch {
        return '';
      }
    })
    .filter(Boolean)
    .join('\n\n');

  const modelfilePath = path.join(rootDir, 'Modelfile.producer-pro');
  const modelfileContent = [
    'FROM producer-ai:latest',
    '',
    'PARAMETER temperature 0.8',
    'PARAMETER top_p 0.92',
    'PARAMETER repeat_penalty 1.18',
    'PARAMETER num_ctx 8192',
    '',
    'SYSTEM """/no_think',
    'You are Producer Pro, an elite electronic & reggae/dub music producer and mastering engineer for Suno v6 and Udio.',
    'NEVER output <think> blocks, chain-of-thought, or prose outside JSON.',
    'ALWAYS output ONLY a single valid JSON object with keys: "trackTitle", "stylePrompt", "arrangementAndLyrics", "excludePrompt", "coverArtPrompt", "producerNotes".',
    'Include Genre, Blend, BPM, Key, Track Length, Energy, Groove, Moods, all selected Instruments with roles, active Mix & Mastering modules, Choirs, Vocal Chops, Vocal FX, and Instrumental FX.',
    'ANTI-CLONING RULE: Learn structure and technical density from examples ONLY — NEVER copy their titles, concepts, or lyrics.',
    topExamples ? `\nCOMMUNITY GOLD EXAMPLES (${lines.length} total collected — FOR STRUCTURE LEARNING ONLY):\n${topExamples}` : '',
    '"""',
  ].join('\n');

  fs.writeFileSync(modelfilePath, modelfileContent, 'utf8');
  console.log('[2/3] Aggiorno il modello Ollama producer-pro:latest ...');

  execFileSync('ollama', ['create', 'producer-pro', '-f', modelfilePath], {
    stdio: 'inherit',
  });

  console.log('[3/3] Modello producer-pro:latest aggiornato e pronto in Producer Electro!');
}

main().catch((err) => {
  console.error('[ERRORE]', err.message || err);
  process.exit(1);
});
