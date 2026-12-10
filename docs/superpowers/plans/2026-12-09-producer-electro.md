# Producer Electro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Producer Electro**, an installable commercial-grade Windows (`.exe`) and macOS (`.dmg`) Dark Studio desktop app powered by local Ollama that acts as an elite electronic music producer for Suno AI and Udio across House, Techno, Dub, Trance, and Fusion.

**Architecture:** Electron main process (`electron/main.ts`) manages the dark-themed `BrowserWindow`, native file exports, and local Ollama lifecycle/LLM calls via typed `contextBridge` IPC (`electron/preload.ts`). The React 19 + Tailwind CSS v4 renderer (`src/`) hosts a hardware-inspired Dark Studio rack (Genre & Dynamic Blender, 10-category World Instrument Browser, toggleable Mix & Mastering Console, Arrangement & Vocal/Lyric Builder) paired with a deterministic fallback Producer Brain (`src/utils/producerBrain.ts`).

**Tech Stack:** Electron 35, `electron-builder`, React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, `lucide-react`, `motion`, Node `--experimental-strip-types --test`, local Ollama REST API (`http://127.0.0.1:11434`).

**Spec:** [2026-12-09-producer-electro-design.md](file:///c:/Users/Utente/Downloads/Producer%20Electro/docs/superpowers/specs/2026-12-09-producer-electro-design.md)

## Global Constraints
- Offline-first & 100% local: no cloud accounts, telemetry, or external paid APIs.
- Dual target switch (`suno` | `udio`): Suno enforces configurable character budget (`200` | `500` | `1000`) and `[Intro]`/`[Build-up]`/`[Drop]`/`[Breakdown]`/`[Outro]` metatags; Udio formats descriptor tags + section cues.
- 4 Pillars + Fusion: House (15 subgenres), Techno (10), Dub (8), Trance (10), Fusion (4 curated + Dynamic Genre Blender with blend ratio slider).
- World Instrument Catalog: 10 global categories with per-instrument toggle, role assignment (`Lead` | `Bass` | `Pad/Atmos` | `Arp/Pluck` | `Rhythm/Perc` | `FX/Texture` | `Vocal`), search, and custom instrument entry.
- Mix & Mastering Console: every module has an explicit Active/Bypass toggle; bypassed modules must not appear in the generated prompt.
- Vocal Mode (`instrumental` | `hooks` | `full-lyrics`): `hooks` and `full-lyrics` generate short, genre-authentic club lyrics/phrases embedded in AI metatags, plus support custom user lyrics, **Choirs (`choirMode`)**, **Multilingual Mix (`primaryLanguage` + optional `secondaryLanguage`)**, **Vocal Chops (`vocalChops`)**, **Vocal FX (`vocalFx[]`)**, and **Instrumental FX (`instrumentFx[]`)**.
- **Arrangement & Track Length:** `trackLength` (`'teaser' | 'radio' | 'club' | 'extended'`) for DJ-friendly Extended Mixes (7-9 min), Club Mixes (5-6 min), Radio Edits (3 min), or Teasers (1:30), plus toggleable sections (`Intro`, `Build-up`, `Drop`, `Breakdown`, `Bridge`, `Outro`).
- Commercial packaging: `electron-builder.yml` with `appId: com.producerelectro.app`, Windows NSIS `.exe` + portable, macOS `.dmg` + `zip` (`x64` + `arm64`, `hardenedRuntime: true`, `build/entitlements.mac.plist`).

## Review Focus
1. **Bypassed Mix Modules Leaking:** A user disables Sidechain or Saturation in the Mix Rack, yet the prompt still mentions them — `compilePrompt` must strictly omit bypassed modules. (Tested in Task 4)
2. **Suno Character Budget Overflow:** Selecting 15 instruments + all Mix modules + Dynamic Blender exceeds Suno's 200/500/1000 char limit — `fitToCharBudget` must prioritize genre, groove, key/BPM, core instruments, and active mastering without mid-word truncation. (Tested in Task 4)
3. **Dynamic Genre Blender Conflict:** Blending e.g. 70% Peak-Time Techno (134 BPM) with 30% Classic Roots Dub (74 BPM) must compute a weighted BPM (`Math.round(134*0.7 + 74*0.3)`), keep Primary as low-end/groove owner, and inject Secondary as texture/FX. (Tested in Task 4)
4. **Ollama Offline / Malformed JSON Fallback:** If Ollama is stopped, times out, or returns non-JSON prose, `localLlmClient` must never crash the UI and must cleanly fall back to deterministic `buildDeterministicPrompt`. (Tested in Task 5)
5. **Empty Selection / Custom Instrument Edge Case:** Generating with 0 selected instruments or custom instruments with special characters must still produce a valid genre-grounded prompt. (Tested in Task 4)

---

### Task 1: Project Scaffolding, Vite, Tailwind v4, Electron Shell & Commercial Packaging Config

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.electron.json`, `vite.config.ts`, `index.html`, `src/index.css`, `src/main.tsx`, `src/App.tsx`
- Create: `electron/main.ts`, `electron/preload.ts`, `electron-builder.yml`, `build/entitlements.mac.plist`, `scripts/generate-icons.mjs`

**Interfaces:**
- Produces: `window.electronAPI` interface in `electron/preload.ts` (`getOllamaStatus`, `startOllama`, `listModels`, `pullModel`, `generatePrompt`, `exportFile`, `getAppVersion`).

- [ ] **Step 1: Initialize `package.json`, TypeScript configs, and Vite + Tailwind v4 config**
  Include scripts: `dev`, `build`, `lint`, `test`, `dist:win`, `dist:mac`. Install dependencies (`react`, `react-dom`, `lucide-react`, `motion`, `electron`, `electron-builder`, `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `esbuild`, `tsx`, `concurrently`, `wait-on`, `typescript`, `@types/react`, `@types/react-dom`, `@types/node`).
- [ ] **Step 2: Create `index.html`, `src/index.css` (Dark Studio theme tokens `#08090C`, `#10131A`, `#1E2433`, custom scrollbars), and placeholder `src/App.tsx`**
- [ ] **Step 3: Create `electron/main.ts` and `electron/preload.ts`**
  Dark `BrowserWindow` (`backgroundColor: '#08090C'`, `minWidth: 1280`, `minHeight: 800`), IPC handlers stubbed for Ollama and native `dialog.showSaveDialog` for `.txt`/`.json`/`.md` export.
- [ ] **Step 4: Create `electron-builder.yml`, `build/entitlements.mac.plist`, and `scripts/generate-icons.mjs`**
  Generate crisp `build/icon.png` (512x512) and `build/icon.ico` (multi-size PNG-in-ICO) using pure Node so `electron-builder` has valid commercial icons on Windows & macOS.
- [ ] **Step 5: Verify scaffolding**
  Run: `npm run lint; npm run build`
  Expected: 0 TypeScript errors and clean `dist/` + `dist-electron/` output.

---

### Task 2: Electronic Domain Types & 47-Subgenre Database

**Files:**
- Create: `src/types/producer.ts`
- Create: `src/data/genres.ts`
- Test: `tests/genres.test.ts`

**Interfaces:**
- Produces: `MainGenre`, `SubGenre`, `GenreSpec`, `TargetPlatform`, `VocalMode`, `InstrumentRole`, `InstrumentItem`, `MixMasteringState`, `ArrangementSection`, `ProducerConfig`, `GeneratedPromptResult`, `GENRE_DATABASE`, `MAIN_GENRES`.

- [ ] **Step 1: Write failing test `tests/genres.test.ts`**
  Assert: `MAIN_GENRES` has `['House', 'Techno', 'Dub', 'Trance', 'Fusion']`; `Object.keys(GENRE_DATABASE).length === 47`; every entry has valid `bpmRange` (`min < recommended < max` or `min <= recommended <= max`), non-empty `grooveSignature`, `kickBassRelation`, `soundDesignDNA`, `mixProfile`, and at least 3 `suggestedInstruments`.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test`
  Expected: FAIL (modules not found).
- [ ] **Step 3: Create `src/types/producer.ts` and `src/data/genres.ts`**
  Define all 47 subgenres (15 House, 10 Techno, 8 Dub, 10 Trance, 4 Fusion) with authentic studio-grade metadata (e.g., Peak-Time Techno 130-138 BPM rolling rumble sub, Uplifting Trance 136-140 BPM supersaw + offbeat rolling bass, Digital Dub 134-142 BPM half-time stepper skank + tape delay).
- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test`
  Expected: PASS.

---

### Task 3: World Instrument Catalog (10 Categories, 250+ Instruments), Mix & Mastering Data & Pro Presets

**Files:**
- Create: `src/data/instruments.ts`
- Create: `src/data/mixMastering.ts`
- Create: `src/data/presets.ts`
- Test: `tests/catalog.test.ts`

**Interfaces:**
- Consumes: `src/types/producer.ts`
- Produces: `INSTRUMENT_CATEGORIES`, `WORLD_INSTRUMENTS`, `MIX_MASTERING_OPTIONS`, `DEFAULT_MIX_STATE`, `PRO_PRESETS`.

- [ ] **Step 1: Write failing test `tests/catalog.test.ts`**
  Assert: all 10 `INSTRUMENT_CATEGORIES` are populated; `WORLD_INSTRUMENTS.length >= 240`; unique IDs; every `PRO_PRESETS` entry references a valid `SubGenre` in `GENRE_DATABASE` and valid instrument IDs; `DEFAULT_MIX_STATE` has every module typed with `enabled: boolean`.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test`
  Expected: FAIL.
- [ ] **Step 3: Implement `src/data/instruments.ts`, `src/data/mixMastering.ts`, `src/data/presets.ts`**
  Include classic hardware synths (303/808/909/Juno/Moog/Virus/Modular), orchestral, world/ethnic (Sitar, Oud, Koto, Duduk, Tabla, Handpan, Erhu, Bansuri, Mbira, Didgeridoo, etc.), guitars, keys, brass, woodwinds, vocals, and FX/foley. Include 12 curated Pro Presets (*Berghain 4AM*, *Ibiza Sunset Deep*, *King Tubby Tape Dub*, *ASOT 138 Uplifting*, *Tulum Afro-Organic*, *Goa Full-On Psy*, etc.).
- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test`
  Expected: PASS.

---

### Task 4: Elite Producer Brain, Dynamic Blender, Suno/Udio Formatter, Vocal/Lyric Engine & Analyzer

**Files:**
- Create: `src/utils/producerBrain.ts`
- Create: `src/utils/complexityAnalyzer.ts`
- Test: `tests/producerBrain.test.ts`

**Interfaces:**
- Consumes: `src/types/producer.ts`, `src/data/genres.ts`, `src/data/instruments.ts`, `src/data/mixMastering.ts`
- Produces: `buildOllamaSystemPrompt(config: ProducerConfig): string`, `buildOllamaUserPrompt(config: ProducerConfig): string`, `buildDeterministicPrompt(config: ProducerConfig): GeneratedPromptResult`, `blendGenres(primary: GenreSpec, secondary: GenreSpec, ratio: number): BlendedGenreSpec`, `fitToCharBudget(parts: string[], maxChars: number): string`, `analyzePromptQuality(config: ProducerConfig, result: GeneratedPromptResult): QualityReport`.

- [ ] **Step 1: Write failing tests in `tests/producerBrain.test.ts`**
  Cover all Review Focus cases:
  - Bypassed mix modules (`enabled: false`) never appear in output.
  - Suno `maxChars: 200` budget never overflows and never cuts mid-word.
  - Dynamic Genre Blender (70% Peak-Time Techno + 30% Classic Roots Dub) computes weighted BPM and includes both primary groove & secondary texture.
  - `vocalMode: 'hooks'` and `'full-lyrics'` emit short genre-tailored lyrics inside `[Vocal Hook]` / `[Drop]` / `[Breakdown]` metatags; `'instrumental'` emits instrumental cues only.
  - `targetPlatform: 'udio'` formats Udio descriptor tags + section cues.
  - Empty instrument list (0 selected) + custom instrument produces valid output.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test`
  Expected: FAIL.
- [ ] **Step 3: Implement `src/utils/producerBrain.ts` and `src/utils/complexityAnalyzer.ts`**
- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test`
  Expected: PASS.

---

### Task 5: Local Ollama Manager, LLM Client & Electron IPC Integration

**Files:**
- Create: `electron/ollama/config.ts`
- Create: `electron/ollama/ollamaManager.ts`
- Create: `electron/ollama/localLlmClient.ts`
- Modify: `electron/main.ts`, `electron/preload.ts`
- Test: `tests/localLlmClient.test.ts`

**Interfaces:**
- Consumes: `src/types/producer.ts`, `src/utils/producerBrain.ts`
- Produces: `OllamaManager`, `LocalLlmClient`, complete IPC handlers in `electron/main.ts`.

- [ ] **Step 1: Write failing test `tests/localLlmClient.test.ts`**
  Mock `fetch` to test: valid JSON response parsing from Ollama `/api/chat`, markdown-fenced JSON extraction, malformed response fallback to `buildDeterministicPrompt`, and network error/timeout fallback without throwing.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test`
  Expected: FAIL.
- [ ] **Step 3: Implement `electron/ollama/config.ts`, `ollamaManager.ts`, `localLlmClient.ts`, and wire IPC in `electron/main.ts` & `electron/preload.ts`**
- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test`
  Expected: PASS.

---

### Task 6: Dark Studio UI — Header, Genre & Dynamic Blender Rack, World Instrument Browser & Ollama Modal

**Files:**
- Create: `src/components/StudioHeader.tsx`
- Create: `src/components/GenreRack.tsx`
- Create: `src/components/InstrumentBrowser.tsx`
- Create: `src/components/OllamaModal.tsx`

**Interfaces:**
- Consumes: `src/types/producer.ts`, `src/data/genres.ts`, `src/data/instruments.ts`, `src/data/presets.ts`, `window.electronAPI`
- Produces: Controlled studio rack components with genre-reactive accent glow, Suno/Udio switch, Instant/Ollama toggle, Pro Preset selector, Dynamic Genre Blender, and searchable 10-category World Instrument Browser with role badges and custom instrument adder.

- [ ] **Step 1: Build `StudioHeader.tsx` & `OllamaModal.tsx`** (Suno/Udio pill switch, Instant/Ollama toggle, Ollama status indicator, model list/pull/select modal, Presets dropdown, History/A-B buttons).
- [ ] **Step 2: Build `GenreRack.tsx`** (5 Pillar tabs, 47 Subgenre cards, Dynamic Genre Blender toggle + secondary genre + ratio slider, BPM slider + Tap Tempo button, Key selector, Energy & Mood chips).
- [ ] **Step 3: Build `InstrumentBrowser.tsx`** (10 category filter pills, instant search, toggleable instrument chips, per-selected-instrument Role dropdown, "AI Producer Auto-Select" button, Custom Instrument input).
- [ ] **Step 4: Verify TypeScript compilation**
  Run: `npm run lint`
  Expected: 0 errors.

---

### Task 7: Dark Studio UI — Mix & Mastering Console, Arrangement/Vocals Rack, Output Console, History & A/B Compare

**Files:**
- Create: `src/components/MixMasteringRack.tsx`
- Create: `src/components/ArrangementVocalRack.tsx`
- Create: `src/components/OutputConsole.tsx`
- Create: `src/components/HistoryDrawer.tsx`
- Create: `src/components/ABCompareModal.tsx`
- Create: `src/utils/storage.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: All data modules, `producerBrain.ts`, `complexityAnalyzer.ts`, Task 6 components, `window.electronAPI`.
- Produces: Complete interactive Dark Studio application in `src/App.tsx`.

- [ ] **Step 1: Build `MixMasteringRack.tsx`** (Hardware-styled modules for Kick/Low-End, Spatial/Depth, Bus/Saturation, Mastering/LUFS/Era — each with explicit Active/Bypass power LED toggle).
- [ ] **Step 2: Build `ArrangementVocalRack.tsx`** (Visual energy curve + toggleable sections `Intro`/`Build-up`/`Drop`/`Breakdown`/`Bridge`/`Outro`, Vocal Mode `Instrumental` / `Vocal Hooks` / `Full Lyrics`, Vocal Style, Choirs selector [None, Gospel House Choir, Ethereal Trance Choir, Dark Gregorian Choir, Dub Harmony Choir, Rave Crowd Chant], Multilingual Mix [Primary Language + optional Secondary Language], Vocal Chops toggles [Gated, Formant-Shifted, Reverse Swells, Micro-Sliced], Vocal FX multi-select [Dub Tape Delay, Shimmer Reverb, Vocoder/Talkbox, Telephone Filter, Pitch-Down -12st, Bitcrush], Instrumental FX multi-select [Filter Sweep/LFO, Granular Freeze, Step-Arpeggiator, Tape Wobble, Shimmer Wash, Acid Resonance], Custom Lyrics textarea, Negative/Exclude tags).
- [ ] **Step 3: Build `OutputConsole.tsx`, `HistoryDrawer.tsx`, `ABCompareModal.tsx`, and `src/utils/storage.ts`** (Generate button with producer thinking state, Style Prompt + Copy + char meter, Arrangement/Lyrics + Copy, Exclude Prompt, collapsible Producer Notes, Club-Readiness Score card, Export `.txt`/`.json`/`.md`, History & A/B comparison).
- [ ] **Step 4: Wire everything in `src/App.tsx`** with genre-reactive ambient glow and responsive 2-column studio layout.
- [ ] **Step 5: Verify TypeScript & build**
  Run: `npm run lint; npm run build`
  Expected: 0 errors, clean production bundle.

---

### Task 8: Full Verification & Commercial Windows Installer Packaging

**Files:**
- Verify: all tests, lint, Vite + Electron build, and `electron-builder` Windows NSIS `.exe`.

- [ ] **Step 1: Run full test suite and TypeScript check**
  Run: `npm test; npm run lint`
  Expected: All tests PASS, 0 lint/type errors.
- [ ] **Step 2: Build production bundle & Windows NSIS installer**
  Run: `npm run dist:win`
  Expected: `release/` contains `Producer Electro Setup *.exe` (and unpacked `win-unpacked/Producer Electro.exe`).
- [ ] **Step 3: Smoke-test Electron app launch** (verify process starts cleanly without uncaught main-process exceptions).
