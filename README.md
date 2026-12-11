<div align="center">

<img src="build/icon.png" alt="Producer Electro Logo" width="110" />

# PRODUCER ELECTRO

**Electronic Music AI Prompt Architect for Suno v6 &amp; Udio — Powered by Local Ollama**

[![Electron](https://img.shields.io/badge/Electron-35-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Ollama](https://img.shields.io/badge/Ollama-100%25_Local-000000?style=for-the-badge&logo=ollama&logoColor=white)](https://ollama.com/)
[![Tests](https://img.shields.io/badge/Tests-33%2F33_Passing-10B981?style=for-the-badge)](tests/)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

*Desktop studio software for Windows &amp; macOS designed like a Dark Hardware DAW Rack — turning musical, sound-design, and mastering decisions into surgical prompts for **Suno v6** and **Udio**.*

</div>

---

## Community-Driven Collective Intelligence

> **Più siamo, più diventa intelligente.**  
> *Producer Electro è un software open-source pensato per la community dei producer.*

- **Condivisione Anonima (Opt-In):** quando un prompt suona alla grande su Suno v6 o Udio, premi **👍 Funziona (Impara)**. Se attivi la condivisione community, la ricetta musicale anonima (genere, BPM, strumenti, mix e struttura — zero dati personali) arricchisce il database collettivo su **Cloudflare Workers + D1**.
- **Sync Cloud:** ogni utente può premere **Sync Cloud** per scaricare i migliori **Gold Examples** votati dalla community e rendere subito più preciso il proprio motore AI locale (`producer-ai` / `producer-pro`).
- **Evoluzione Continua (QLoRA):** più producer usano e votano i prompt, più il dataset collettivo cresce per addestrare versioni sempre più potenti del modello **Producer AI**.

---

## Key Capabilities

| Module | What It Does |
| :--- | :--- |
| **47 Electronic Subgenres + Fusion Lab** | **House** (15), **Techno** (10), **Dub** (8), **Trance** (10), **Fusion** (4) + **Dynamic Genre Blender** with weighted BPM calculation. |
| **Sonic DNA &amp; Reference Translator** | 20+ curated producer sonic signatures (**Ben Böhmer**, **Carl Cox**, **Tale Of Us**, **Charlotte de Witte**, **Black Coffee**, **King Tubby**, **Armin van Buuren**, **Infected Mushroom**, etc.) + AI deconstruction of any reference track — **zero artist names** leaked into Suno/Udio prompts. |
| **255+ World Instruments &amp; Drag-and-Drop Priority** | 10 global categories (analog/modular synths, 808/909 drum machines, orchestral, ethnic/world, vocals, FX) with inline **Mix Roles**, **AI Smart Select**, and **Drag &amp; Drop** ordering to control Suno/Udio's top-token weighting. |
| **15-Module Mix &amp; Mastering Console + Live Clash Advisor** | Toggleable Active/Bypass processors (*Sidechain, Sub Mono, Kick, Bass Texture, Stereo Width, Mid/Side, Reverb, Delay, Bus Compression, Transient Shaper, Saturation, LUFS Target, True Peak dBTP, Spectral Tilt, Era*) with real-time **Frequency Clash Advisor**. |
| **Web Audio Groove &amp; Camelot Scale Preview** | Built-in Web Audio API synthesizer (zero external audio files) to audition **BPM + Groove Feel** and **Key/Scale** (with **Camelot Wheel** codes &amp; harmonic neighbors) live by ear. |
| **Suno v6 &amp; Udio Dual Target + EP Release Pack** | Target switch with Suno char budget (`200/500/1000`), **Top-5 High-Weight Token** indicator, **Suno Extend Continuity** (`Drop 2` / `DJ Outro`), **Cover Art Prompt**, and 1-click **3-Version EP Pack** (*Original Club Mix*, *Dub/Instrumental*, *Radio Edit*). |
| **Suno v6 Engine Controls &amp; Studio Bridge** | Dedicated **Vocal Gender**, **Duration** (`Auto` / `1:00–8:00`), **Max Mode**, **Weirdness**, **Style Influence**, **Variety**, and **Personalize** controls with **Auto-Tune da Genere**, **Suno Stem-Layer Mode** (`Kick & Sub`, `Drums`, `Bassline`, `Lead/Arp`, `Pad`, `Vocals`, `FX`), plus 1-click **Invia a Suno** (`suno.com/create`). |
| **Ableton Live Bridge (MIDI, Mix/Master &amp; Automazioni)** | Native TCP Bridge (`127.0.0.1:9877`, compatible with `ProducerElectroAbleton` &amp; `ahujasid/ableton-mcp`) with 1-click Remote Script installer: creates Audio Stem tracks, 4 MIDI tracks in Key (`Drum Rack`, `Operator`, `Wavetable`, `Drift`), native Mix/Master chains (`Utility`, `EQ Eight`, `Saturator`, `Glue Compressor`, `Limiter`), and clip automations. |
| **Producer AI Command Chat + HD Neural Voice** | Always-visible first-page chat powered by local Ollama (`producer-ai` / `producer-pro`) with **HD Natural Neural Voice** (`msedge-tts`), controlling Rack settings, Suno stems/prompts, and Ableton tracks/automations via natural language. |
| **Sound Engineer &amp; Mastering Brain** | Built-in audio engineering knowledge base (Sub `< 120 Hz` mono/phase, `50–65 Hz` kick-bass pocket, BPM-synced sidechain ms, `200–400 Hz` mud carving, `-6 dBFS` headroom, LUFS/dBTP targets, build-up automation curves) injected into chat &amp; Modelfiles. |
| **Vocals, Choirs, Bilingual Mix &amp; AI Sparks** | `Instrumental`, `Vocal Hooks`, and `Full Lyrics` modes; **Choirs**, **Bilingual Language Mix**, **Vocal Chops**, **14 Vocal FX**, **16 Instrumental FX**, plus **100% Generative Idea Spark (3 AI)** with rotating creative lenses &amp; anti-repeat memory, and **3-choice AI Lyrics Spark**. |
| **Self-Learning Memory &amp; QLoRA Export** | **👍 / 👎 Feedback** builds a local **Gold Examples** RAG memory used by `producer-ai` / `producer-pro` (1-click Modelfile builder) and exports **ChatML `.jsonl`** datasets ready for Unsloth QLoRA fine-tuning. |

---

## Architecture

```mermaid
flowchart LR
  UI["Dark Studio React 19 UI\n(DAW Titlebar, Racks, WebAudio)"] --> IPC["Electron Preload\nTyped contextBridge"]
  IPC --> Main["Electron Main Process"]
  Main --> Ollama["Local Ollama Engine\n(producer-ai / producer-pro)"]
  Main --> Brain["Deterministic Producer Brain\n& Quality / Clash Analyzer"]
  Brain --> Output["Suno v6 / Udio Prompt\n+ EP Pack + Cover Art + QLoRA JSONL"]
  Output -->|1-Click Autofill| SunoBridge["Integrated Suno Studio Bridge\n(suno.com/create)"]
  UI -->|TCP :9877 + MIDI + Auto| Ableton["Ableton Live Bridge\n(Native Instruments, Mix & Master)"]
  Ollama --> Brain
```

---

## Quick Start

### Prerequisites
- **Node.js 22+**
- **Ollama** installed locally ([ollama.com](https://ollama.com))

### Run in Development
```bash
npm install
npm test
npm run dev
```

### Windows One-Click Test & Portable Launch
Double-click **`TEST_FUNZIONALITA.bat`** to run all 33 tests, TypeScript checks, production build, and launch the portable desktop app without installing.

### Create the Dedicated `producer-ai` Ollama Model
```bash
ollama pull hf.co/XHToken/Spark-X2.6-4B-GGUF:Spark-X2.6-4B-Q4_K_M.gguf
ollama create producer-ai -f Modelfile.producer-ai
```
*(Or click **"Crea / Aggiorna producer-pro"** directly inside the app's Ollama modal to bake your Gold Examples into a custom model.)*

---

## Commercial Packaging (Windows &amp; macOS)

```bash
# Windows NSIS Installer (.exe)
npm run dist:win

# macOS Disk Image (.dmg + .zip for x64 & arm64)
npm run dist:mac
```

GitHub Actions (`.github/workflows/build.yml`) is pre-configured to run CI tests on every push and build both Windows `.exe` and macOS `.dmg` packages on release tags (`v*`) or manual dispatch.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + G` / `Cmd + G` | Generate Prompt |
| `Ctrl + 1..4` | Switch Studio Rack (`Genre`, `Instruments`, `Mix & Mastering`, `Arrangement`) |
| `Space` | Live Tap Tempo (when not typing in a field) |

---

## Documentation

- **[Manuale Completo del Software](docs/MANUALE_SOFTWARE.md)** — Guida dettagliata a tutti i rack, Sonic DNA Translator, Preview Web Audio, Camelot Wheel, Clash Advisor, EP Pack e scorciatoie DAW.
- **[Guida Modelli AI Locali & Modelfile](docs/GUIDA_MODELLO_OLLAMA.md)** — Istruzioni passo-passo per creare `producer-ai`, `producer-pro` (1-click) ed esportare dataset QLoRA per RTX 4060.

---

## License

Released under the [MIT License](LICENSE).
