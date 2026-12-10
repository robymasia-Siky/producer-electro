# Producer Electro — Software Design Specification

**Date:** 2026-12-09  
**Workspace:** `c:\Users\Utente\Downloads\Producer Electro`  
**Reference:** `C:\Users\Utente\Downloads\Siky-main\Siky-main` (Suno Prompt Architect Offline Edition)

---

## 1. Intent & Vision

**Producer Electro** is a commercial-grade, offline-first desktop application for **Windows** (`.exe` NSIS installer) and **macOS** (`.dmg` / `.app`), powered locally by **Ollama**.

It is purpose-built for electronic music creators using **Suno AI** and **Udio**. Rather than acting as a generic tag concatenator, the software behaves like an **elite club & festival electronic music producer**: it understands subgenre-specific groove pockets, kick-bass phase/sidechain relationships, harmonic tension, sound design, and mix/mastering translation, turning user-selected rack modules into high-density, token-optimized prompts ready to paste into Suno AI or Udio.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Deep Electronic Specialization:** Cover **House**, **Techno**, **Dub**, and **Trance** with all major and underground subcategories (40+ subgenres), plus a **Cross-Genre Fusion** mode.
2. **Dual AI Target Engine (`Suno AI` | `Udio`):** Explicit top-level switch that adapts output formatting, tag syntax, character/token budget, structural metatags (`[Intro]`, `[Build-up]`, `[Drop]`, `[Breakdown]`, `[Bridge]`, `[Outro]`), and negative/exclude prompts.
3. **Top-Level Producer Brain (Local Ollama + Deterministic Fallback):**
   - Seamless local Ollama integration (auto-detect, auto-launch if installed, model selector, model pull/download UI, connection health pill).
   - Elite Producer system prompting that synthesizes genre rules, selected instruments, and mix/mastering parameters into cohesive, authentic prompts + optional "Producer Notes" explaining *why* the sonic choices work.
   - Instant deterministic fallback engine when Ollama is offline or when the user toggles "Instant Mode".
4. **Encyclopedic World Instrument & Sound Catalog:** Selectable, searchable, filterable catalog of **all major instrument families worldwide** (electronic synths, drum machines, modular, orchestral, world/ethnic, keyboards, guitars, brass/woodwinds, percussion, vocals, FX/foley) with per-instrument role assignment and custom user entries.
5. **Detailed Selectable Mix & Mastering Console:** Granular, toggleable engineering parameters (Sidechain, Sub Mono, Kick Punch, Stereo Width, Reverb/Delay architecture, Compression, Harmonic Saturation, Loudness LUFS target, Spectral Tilt, Era/Medium).
6. **Luxury Dark Studio UI:** Hardware-inspired dark aesthetic (`#08090C` obsidian chassis, `#10131A` brushed rack panels, genre-reactive accent lighting, monospace telemetry, animated energy/arrangement curve, one-click pro presets, history drawer, A/B prompt comparator).
7. **Commercial Desktop Packaging:** Configured via `electron-builder` for Windows NSIS `.exe` installer (buildable and verifiable on Windows) and macOS `.dmg` / `.app` (configured and ready to build on macOS).

### Non-Goals
- Not a DAW or audio synthesis engine (does not generate `.wav`/`.mp3` audio directly).
- No cloud accounts, telemetry, or external paid API dependencies (100% local & offline-capable).

### Anti-Goals
- Generic, cliché prompts (e.g., *"cool electronic beat with nice synths"*).
- Unstructured walls of hundreds of raw checkboxes without search, category tabs, quick-toggles, and smart presets.
- Requiring users to edit config files or run terminal commands to use the app.

---

## 3. Architecture & Approach

### Selected Approach: Electron + React 19 + Vite + TypeScript + Tailwind CSS v4
- **Why:** Reuses and elevates the proven TypeScript/Ollama architecture from `Siky-main` while delivering a true installable commercial desktop app (`electron-builder` -> Windows `.exe` NSIS + macOS `.dmg`) with zero Rust toolchain friction.
- **Alternatives Considered & Rejected:**
  - *Tauri v2 + Rust:* Smaller binary (~20 MB vs ~140 MB), but requires rewriting `ollama_manager` and `local_llm_client` in Rust and adds cross-platform native build complexity.
  - *Web App + `.bat`/`.ps1` scripts (Siky-main style):* Fails the requirement for a commercial installable Windows/macOS software.

### Process & IPC Architecture
- **Main Process (`electron/main.ts`):**
  - Creates dark-themed `BrowserWindow` (minimum `1280x800`, default `1480x920`, `#08090C` background to prevent white flash).
  - Manages Ollama lifecycle via `electron/ollama/ollamaManager.ts` (detect binary/service, start daemon if needed, list/pull models, stream/abort generation).
  - Executes prompt generation via `electron/ollama/localLlmClient.ts` with structured JSON/text parsing and automatic fallback.
  - Handles native file save dialogs for exporting prompts (`.txt`, `.json`, `.md`).
- **Preload Bridge (`electron/preload.ts`):**
  - Exposes typed `window.electronAPI` via `contextBridge` (`getOllamaStatus`, `startOllama`, `listModels`, `pullModel`, `generatePrompt`, `exportFile`, `getAppVersion`).
- **Renderer (`src/`):**
  - Pure React 19 + TypeScript + Tailwind CSS v4 + `lucide-react` + `motion`.
  - Persists user history, favorites, and custom presets in `localStorage` (versioned schema).

---

## 4. Domain & Feature Design

### 4.1 Electronic Genre & Subgenre Matrix (4 Pillars + Fusion)
Each subgenre stores: `bpmRange` (`min`, `max`, `recommended`), `defaultKey`, `grooveSignature`, `kickBassRelation`, `soundDesignDNA`, `mixProfile`, `suggestedInstruments`, `suggestedMoods`, `producerTips`.

1. **House (15 Subgenres):**
   - Deep House, Tech House, Afro House, Organic House, Melodic House, Progressive House, Bass House, Jackin House, French / Nu-Disco House, Minimal / Deep Tech, Acid House, Future House, Tribal House, Soulful / Vocal House, Chicago / Classic House.
2. **Techno (10 Subgenres):**
   - Peak-Time / Driving Techno, Melodic Techno, Minimal Techno, Industrial Techno, Hard Techno / Schranz, Acid Techno, Hypnotic / Raw Techno, Dub Techno, Detroit Techno, Psy-Techno.
3. **Dub (8 Subgenres):**
   - Classic Roots Dub, Digital Dub / Stepper, Dub Techno, Ambient Dub, Psy-Dub, UK Bass / Dubwise, Industrial Dub, Space / Cosmic Dub.
4. **Trance (10 Subgenres):**
   - Uplifting Trance, Progressive Trance, Psytrance (Full-On), Progressive Psytrance, Dark / Forest Psytrance, Hi-Tech Psytrance, Tech Trance, Vocal Trance, Acid Trance, Goa Trance.
5. **Fusion / Hybrid Lab (4 Curated Subgenres + Dynamic Genre Blender):**
   - **4 Curated Hybrid Subgenres:** Dub-House Fusion, Afro-Melodic Techno, Acid-Trance Crossover, Breakbeat-Techno Hybrid.
   - **Dynamic Genre Blender (Optional Toggle):** Lets the producer pick any Primary Subgenre + any Secondary Subgenre with a blend ratio slider (e.g., 70% Peak-Time Techno / 30% Psy-Dub). `producerBrain` merges BPM ranges (weighted average), combines compatible groove/kick-bass rules (primary owns the low-end pocket; secondary injects texture, tops, and harmonic/FX DNA), and compiles a cohesive hybrid prompt.

### 4.2 Target Platform Modes (`Suno AI` vs `Udio`) & Vocal/Lyric Engine
- **Vocal Mode (`Instrumental` | `Vocal Hooks / Chants` | `Full Electronic Lyrics`):**
  - **Instrumental:** Pure instrumental cues and arrangement metatags (`[Intro: ...]`, `[Build-up: ...]`, `[Drop: ...]`, `[Breakdown: ...]`, `[Outro: ...]`).
  - **Vocal Hooks / Full Electronic Lyrics:** Generates genre-authentic, short, rhythmic, club-ready lyrics/hooks in the selected language (e.g., hypnotic Techno phrases, soulful House hooks, spiritual Dub chants, euphoric Trance lines) embedded directly inside the essential AI generator structural & performance metatags (`[Verse]`, `[Pre-Drop]`, `[Vocal Hook]`, `[Drop]`, `[Breakdown]`, `[Chant]`, `[Outro]`). Also supports pasting custom user lyrics to be formatted with producer metatags.
- **Suno AI Mode:**
  - Generates **Style of Music** prompt (concise, high-signal, configurable character limit e.g. 200 / 500 / 1000 chars depending on Suno v3.5/v4/v4.5).
  - Generates **Structured Lyrics / Arrangement Metatags** with embedded instrumental, dynamic, and vocal cues.
  - Generates **Exclude Styles** (Negative Prompt) to prevent unwanted genres/artifacts.
- **Udio Mode:**
  - Generates **Descriptor Tag Prompt** optimized for Udio's natural-language + comma-separated tag parser (genre lineage, era, production fidelity, instrumentation, mix character).
  - Generates **Section-by-Section Cue Sheet / Lyrics** (`[Intro]`, `[Verse/Groove]`, `[Drop/Climax]`, `[Outro]`) + **Negative Tags**.

### 4.3 Encyclopedic World Instrument & Sound Selector
Every instrument is toggleable (activate/deactivate), searchable by name/tag/region/character, filterable by **10 Global Categories**, and assignable to a **Track Role** (`Lead`, `Bass`, `Pad/Atmos`, `Arp/Pluck`, `Rhythm/Perc`, `FX/Texture`, `Vocal`):
1. **Analog & Digital Synthesizers** (Minimoog, Sub 37, TB-303, Juno-106, Jupiter-8, SH-101, Prophet-5/6, OB-Xa, Virus TI, Serum/Vital Wavetable, DX7 FM, Buchla/Eurorack Modular, Granular Synth, etc.)
2. **Drum Machines & Electronic Percussion** (TR-808, TR-909, TR-707, TR-606, LinnDrum, Digitakt, Industrial Metal Clangs, FM Percussion, Modular Kicks, etc.)
3. **Bass & Sub Architecture** (Pure Sine Sub, Reese Bass, Acid 303 Squelch, Rolling 16th Psy-Bass, FM Donk/Pluck, Dub Sub Bass, Upright/Electric Bass, etc.)
4. **Keyboards, Organs & Pianos** (Rhodes Mk1/Mk2, Wurlitzer, Hammond B3, Korg M1 Piano, Grand Piano, Felt Piano, Clavinet, Pipe Organ, Harpsichord, Celesta, Accordion, etc.)
5. **Guitars & Plucked Strings** (Dub Skank Electric, Funk Clean Strat, Distorted Guitar, Nylon/Acoustic, Sitar, Oud, Koto, Shamisen, Guzheng, Pipa, Harp, Banjo, Mandolin, Bouzouki, Kora, Kalimba, etc.)
6. **Orchestral & Bowed Strings** (Solo Violin, Viola, Cello, Contrabass, Full Legato Strings, Staccato/Spiccato Strings, Pizzicato, Erhu, Hurdy-Gurdy, Sarangi, etc.)
7. **Brass & Woodwinds** (Trumpet, Dub Horn/Muted Trumpet, Trombone, French Horn, Tuba, Alto/Tenor/Soprano Sax, Concert Flute, Shakuhachi, Bansuri, Duduk, Ney, Pan Flute, Bagpipes, Didgeridoo, Clarinet, Oboe, etc.)
8. **World & Acoustic Percussion** (Congas, Bongos, Timbales, Djembe, Tabla, Darbuka, Cajon, Taiko, Marimba, Vibraphone, Handpan/Hang Drum, Steel Pan, Tibetan Singing Bowls, Gongs, Shakers, Cabasa, Cowbell, Agogo, etc.)
9. **Vocals, Chops & Choirs** (Soulful Diva House Vocal, Chopped Vocal Formants, Ethereal Whisper, Spoken Word/MC, Dub Delay Chants, Vocoder, Talkbox, Cinematic Choir, Throat Singing, etc.)
10. **FX, Risers & Foley** (White Noise Sweeps, Tape Delay Feedback, Spring Reverb Boing, Vinyl Crackle, Rain/Urban Field Recordings, Sub Drops, Granular Glitches, Dub Sirens, etc.)
- Includes a **Custom Instrument Input** so users can add any niche instrument or hardware model on the fly, plus **"AI Producer Auto-Select"** which picks an authentic ensemble for the chosen subgenre.

### 4.4 Detailed Selectable Mix & Mastering Console
Each module has an **Active/Bypass toggle** (only active modules are injected into the prompt) plus selectable precision options:
- **Kick & Low-End Dynamics:** Sidechain Pumping (`Off`, `Subtle Glue`, `Classic 4/4 Pump`, `Heavy French-House Duck`), Sub-Bass Mono (`<90Hz Mono`, `<120Hz Mono`, `Wide Sub`), Kick Character (`Deep Analog 808`, `Punchy 909`, `Clicks & Transient`, `Distorted Industrial`).
- **Spatial & Depth:** Stereo Width (`Club Mono-Safe`, `Wide Atmospheric`, `Hyper-Wide Binaural`), Reverb Engine (`Spring Dub Tank`, `Vintage Plate`, `Massive Shimmer Hall`, `Tight Club Room`, `Bone Dry`), Delay Matrix (`Analog Tape Echo`, `Dotted-8th Ping-Pong`, `Dub Feedback Oscillation`, `Slapback`).
- **Bus Processing & Saturation:** Compression (`SSL G-Bus Glue`, `Parallel NY Crunch`, `Heavy Brickwall Club`, `Dynamic Open`), Saturation (`Warm Tape 15ips`, `Tube Overdrive`, `Console Analog Heat`, `Clean Digital`, `Lo-Fi Bitcrushed`).
- **Mastering & Spectral Balance:** Loudness Target (`Festival -6 LUFS`, `Club Ready -8 LUFS`, `Streaming -10 LUFS`, `Dynamic Vinyl -12 LUFS`), Spectral Tilt (`Sub-Heavy Dark`, `Warm Analog`, `Crisp Modern Highs`, `Mid-Scooped`), Medium/Era (`90s Analog Vinyl`, `2000s CDJ Club`, `Modern 2026 Festival`, `Dubplate Acetate`).

### 4.5 Top-Level Producer Features
- **Arrangement Curve & Section Builder:** Visual timeline showing energy flow across `Intro -> Build -> Drop 1 -> Breakdown -> Build 2 -> Drop 2 -> Outro` with per-section toggles and density sliders.
- **One-Click Pro Presets:** 12+ curated studio presets (e.g., *Berghain 4AM Peak-Time*, *Ibiza Sunset Deep House*, *King Tubby Tape Dub*, *ASOT 138 Uplifting Trance*, *Tulum Afro-Organic*, *Goa Full-On Psy*).
- **Prompt Quality & Club-Readiness Analyzer:** Real-time meter scoring Genre Coherence, Mix Clarity, Token Efficiency, and Suno/Udio Compatibility.
- **A/B Prompt Comparator:** Compare two generated variations side-by-side.
- **History & Favorites Drawer:** Persistent local history with search, star/pin, and one-click reload into the rack.

---

## 5. UI / UX Design ("Dark Studio Hardware")

- **Palette:**
  - Background Chassis: `#08090C`
  - Rack Modules: `#10131A` with `1px solid #1E2433` and subtle top highlight `rgba(255,255,255,0.04)`
  - Genre-Reactive Accent Glows:
    - House: `#F59E0B` (Warm Amber/Gold)
    - Techno: `#06B6D4` / `#EF4444` (Acid Cyan / Peak Crimson)
    - Dub: `#10B981` / `#8B5CF6` (Emerald / UV Violet)
    - Trance: `#6366F1` / `#EC4899` (Electric Indigo / Magenta)
    - Fusion: `#38BDF8` (Sky Cyan)
- **Layout:**
  - **Top Studio Bar:** App branding, `Suno AI` / `Udio` switch, `Instant` / `Ollama AI` mode switch, Ollama status & model pill, Presets, History, Guide.
  - **Main 2-Column Studio Workspace:**
    - **Left/Center Rack (~60%):** Tabbed/accordion hardware modules:
      1. *Genre & Vibe* (4 Pillars + Subgenre cards, BPM slider/tap, Key selector, Energy, Mood chips)
      2. *World Instruments* (Category pills, search, role selector, active signal chain chips)
      3. *Mix & Mastering* (Toggleable hardware-style rack switches for Low-End, Space, Bus/Saturation, Mastering)
      4. *Arrangement & Vocals* (Section toggles, Vocal style/language, Negative/Exclude tags)
    - **Right Sticky Output Console (~40%):**
      - Prominent **Generate Prompt** button (with producer animation while Ollama thinks)
      - **Style Prompt** card + Copy button + character/token counter
      - **Arrangement / Metatags** card + Copy button
      - **Exclude / Negative Prompt** card
      - **Producer Notes** (collapsible insight on why the kick/bass/mix works)
      - **Club-Readiness Score** + Export (`.txt` / `.json` / `.md`) & Save to A/B Compare.

---

## 6. Commercial Packaging (Windows & macOS)

- **`electron-builder.yml`:**
  - `appId`: `com.producerelectro.app`
  - `productName`: `Producer Electro`
  - **Windows:** `nsis` installer (`.exe`, desktop & start menu shortcuts, custom icon, user-selectable install dir) + `portable` option. Ready for optional Authenticode signing via env vars; builds unsigned cleanly locally.
  - **macOS:** `dmg` + `zip` (`x64` + `arm64` targets, category `public.app-category.music`), configured with `hardenedRuntime: true` and `build/entitlements.mac.plist` ready for Apple Developer ID signing & notarization when credentials are provided, while supporting unsigned local builds.
- **Build & Dev Scripts (`package.json`):**
  - `npm run dev` — Vite dev server + Electron hot-launch
  - `npm run build` — TypeScript check + Vite build + Electron main/preload bundle
  - `npm run dist:win` — Builds Windows NSIS `.exe` installer
  - `npm run dist:mac` — Builds macOS `.dmg` (run on macOS)
  - `npm test` — Unit tests for `producerBrain`, `complexityAnalyzer`, and `localLlmClient`

---

## 7. What's Left to the Builder
- Exact SVG/icon styling and micro-animations (`motion`) for the Dark Studio Rack.
- Exact wording of the 12+ pro presets and 40+ subgenre metadata entries, ensuring every Suno/Udio prompt stays punchy and free of redundant filler.
- Generating crisp app icons (`build/icon.ico`, `build/icon.icns`, `build/icon.png`) for Windows and macOS installers.
