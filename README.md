<div align="center">

<img src="build/icon.png" alt="Producer Electro Logo" width="110" />

# PRODUCER ELECTRO

**Electronic Music AI Studio: Suno v6 Prompt &amp; Stem Architect + Ableton Live Native MIDI, Mix, Mastering &amp; Envelopes — Powered by Local `producer-ai-pro`**

[![Electron](https://img.shields.io/badge/Electron-35-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Ollama](https://img.shields.io/badge/Ollama-100%25_Local-000000?style=for-the-badge&logo=ollama&logoColor=white)](https://ollama.com/)
[![Tests](https://img.shields.io/badge/Tests-34%2F34_Passing-10B981?style=for-the-badge)](tests/)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

*Desktop studio software for Windows &amp; macOS designed like a Dark Hardware DAW Rack — turning musical, sound-design, and mastering decisions into surgical prompts &amp; isolated stems for **Suno v6** / **Udio**, and building real **MIDI tracks, native instruments, Mix/Master chains, and Envelopes directly inside Ableton Live**.*

</div>

---

## Anteprima del Software (Screenshots)

| Studio Overview &amp; Producer AI Chat | Ableton Live Studio Bridge (Suno Stems &amp; DAW) |
| :---: | :---: |
| ![Studio Overview](docs/screenshots/studio-overview.png) | ![Ableton Live Studio Bridge](docs/screenshots/ableton-live-bridge.png) |

| 15-Module Mix &amp; Mastering Console + Clash Advisor | Arrangement Energy Curve &amp; Suno Output |
| :---: | :---: |
| ![Mix & Master Console](docs/screenshots/mix-master-console.png) | ![Suno & Ableton Output](docs/screenshots/suno-ableton-output.png) |

<div align="center">
<img src="docs/screenshots/splash-screen.png" alt="Producer Electro Splash Screen" width="460" />
<br/>
<sub><b>Professional Studio Splash Screen</b> — avvio pulito senza finestre terminale su Windows.</sub>
</div>

---

## Community-Driven Collective Intelligence

> **Più siamo, più diventa intelligente.**  
> *Producer Electro è un software open-source pensato per la community dei producer.*

- **Condivisione Anonima (Opt-In):** quando un prompt suona alla grande su Suno v6 o Udio, premi **👍 Funziona (Impara)** (con conferma visiva di invio al database cloud). La ricetta musicale anonima (genere, BPM, strumenti, mix e struttura — zero dati personali) arricchisce il database collettivo su **Cloudflare Workers + D1**.
- **Sync Cloud:** ogni utente può premere **Sync Cloud** per scaricare i migliori **Gold Examples** votati dalla community e rendere subito più preciso il proprio motore AI locale (`producer-ai-pro` / `producer-ai`).
- **Evoluzione Continua (QLoRA):** più producer usano e votano i prompt, più il dataset collettivo cresce per addestrare versioni sempre più potenti del modello **Producer AI**.

---

## Tutte le Funzionalità per Suno AI (v6 Engine &amp; Studio Bridge)

Producer Electro tratta **Suno v6** come un vero motore di sintesi controllabile al millimetro:

- **Suno v6 Engine Controls dedicati:** controllo diretto di **Vocal Gender** (`Auto` / `Male` / `Female`), **Duration** (`Auto` o `1:00–8:00`), **Max Mode**, **Weirdness (%)**, **Style Influence (%)**, **Variety (%)** e **Personalize**, con pulsante **Auto-Tune da Genere** per tarare automaticamente i parametri sullo stile scelto.
- **Zona Peso Massimo (Top-5 High-Weight Tokens):** evidenzia i primi 5 token dello *Style Prompt* (Genere, BPM, Tonalità, Durata/Mix, Energia), cioè le parole su cui Suno v6 e Udio applicano il peso maggiore.
- **Suno Character Budget (`200 / 500 / 1000`):** compressione intelligente senza mai troncare parole a metà e senza perdere strumenti, FX o scelte di mix.
- **Suno Stem-Layer Mode (`Full Mix` o Stems Isolati):** genera prompt chirurgici per ottenere **solo uno strumento/layer isolato** da Suno (`Kick & Sub`, `Drums & Perc`, `Bassline`, `Lead / Arp`, `Pad / Atmos`, `Vocals / Choir`, `FX & Risers`), evitando che Suno aggiunga strumenti indesiderati.
- **Suno Studio Bridge Integrato (`Invia a Suno`):** apre `suno.com/create` dentro una finestra Electron dedicata (con il tuo account Suno regolare, zero rischio ban), seleziona **Custom**, compila istantaneamente **Title**, **Style of Music**, **Exclude Styles**, slider/controlli v6 e incolla **Arrangement &amp; Metatags / Lyrics** con formattazione esatta tramite clipboard nativa (`Compila Campi` + `Copia Lyrics` sempre pronti nella barra in basso).
- **Suno Extend Continuity &amp; 3-Version EP Pack:** genera estensioni coerenti (`Drop 2` / `DJ Outro`), **Cover Art Prompt** e pacchetti EP completi in 1 click (*Original Club Mix*, *Dub/Instrumental*, *Radio Edit*).
- **Idea Spark &amp; Lyrics Spark Generative (3 scelte AI):** 3 concetti creativi sempre diversi (con memoria anti-ripetizione) e 3 testi/metatag pronti per Suno, più editor **Custom Lyrics** integrato.

---

## Suno AI → Ableton Live: Tracce Finite e Linee di Strumenti (Stems)

Grazie all'integrazione tra **Suno Stem-Layer Mode** e **Ableton Live Studio Bridge (`TCP 127.0.0.1:9877`)**, puoi usare Suno sia per **tracce finite** sia come generatore di **singole linee di strumenti** da assemblare e rifinire dentro Ableton Live:

1. **Tracce Finite (`Full Mix`) → Ableton Mastering:** genera una traccia completa su Suno con il tuo arrangiamento (`[Intro]`, `[Build-up]`, `[Drop]`, `[Breakdown]`, `[Outro]`), portala in Ableton Live e applica la catena di **Mastering nativo** (`EQ Eight`, `Glue Compressor`, `Saturator`, `Limiter`) calibrata sul target LUFS / dBTP del genere.
2. **Linee di Strumenti Isolate (`Stems da Suno → Tracce Audio Ableton`):**
   - Dal tab **5. Ableton Live** seleziona gli stem che vuoi produrre con Suno: **`Kick & Sub`**, **`Drums & Perc`**, **`Bassline`**, **`Lead / Arp`**, **`Pad / Atmos`**, **`Vocals / Choir`**, **`FX & Risers`**.
   - Clicca **`⚡ Suno`** accanto a qualsiasi stem: Producer Electro genera subito il prompt isolato (es. *solo bassline a 136 BPM in F# minor, no drums, no pads*) pronto per **Invia a Suno**.
   - Sincronizza le tracce audio corrispondenti in Ableton Live mantenendo **BPM, Tonalità (Camelot Key) e struttura dell'arrangiamento** perfettamente allineati.

---

## Generazione di Mix, Mastering, Envelopes e MIDI in Ableton Live con il Modello AI

Il nostro modello locale (**`producer-ai-pro`** basato su QLoRA + conoscenze da **Ingegnere del Suono** + **HuggingFace DiffVox RAG**) dialoga direttamente con Ableton Live tramite il Remote Script (`ProducerElectroAbleton`, compatibile anche con `ahujasid/ableton-mcp`):

- **Creazione Tracce MIDI &amp; Strumenti Nativi Ableton:** genera 4+ tracce MIDI in tonalità (rispettando Scala e codice Camelot) equipaggiate con strumenti nativi Ableton (**`Drum Rack`**, **`Operator`**, **`Wavetable`**, **`Drift`**) e scrive clip con note e pattern ritmici/melodici coerenti con il genere.
- **Mix &amp; Mastering Automatico con Device Nativi Ableton:** inserisce e regola le catene **`Utility`**, **`EQ Eight`**, **`Saturator`**, **`Glue Compressor`** e **`Limiter`** applicando le regole reali di ingegneria del suono:
  - Sub `< 120 Hz` centrato in mono per evitare cancellazioni di fase nei club.
  - Carving `200–400 Hz` per eliminare il fango e aprire il pocket kick/basso (`50–65 Hz`).
  - Sidechain ducking in millisecondi calcolato esattamente sul BPM del progetto.
  - Target **LUFS** (`-7` / `-9` / `-14`) e **True Peak (`dBTP`)** coerenti con Club o Streaming.
- **Envelopes &amp; Automazioni sui Clip e Parametri:** genera curve di inviluppo e automazione direttamente in Ableton Live per **Filter Sweep**, **Build-up Risers**, **Reverb / Delay Throws**, **Volume / Sidechain Pumping** e transizioni tra sezioni (`Intro → Build-up → Drop → Breakdown`).
- **Producer AI Command Chat + Voce Neurale HD:** sempre visibile in prima pagina, permette di chiedere a voce o via testo (es. *"Imposta Melodic Techno a 126 BPM in F minor, prepara lo stem Bassline per Suno e crea le tracce MIDI + automazioni filter sweep su Ableton"*), con risposta parlata naturale (**`msedge-tts`**) e opzione **Auto-Ableton**.

---

## Key Capabilities Summary

| Module | What It Does |
| :--- | :--- |
| **47 Electronic Subgenres + Fusion Lab** | **House** (15), **Techno** (10), **Dub** (8), **Trance** (10), **Fusion** (4) + **Dynamic Genre Blender** with weighted BPM calculation. |
| **Sonic DNA &amp; Reference Translator** | 20+ curated producer sonic signatures (**Ben Böhmer**, **Carl Cox**, **Tale Of Us**, **Charlotte de Witte**, **Black Coffee**, **King Tubby**, **Armin van Buuren**, **Infected Mushroom**, etc.) + AI deconstruction of any reference track — **zero artist names** leaked into Suno/Udio prompts. |
| **255+ World Instruments &amp; Drag-and-Drop Priority** | 10 global categories (analog/modular synths, 808/909 drum machines, orchestral, ethnic/world, vocals, FX) with inline **Mix Roles**, **AI Smart Select**, and **Drag &amp; Drop** ordering. |
| **15-Module Mix &amp; Mastering Console + Clash Advisor** | Active/Bypass hardware &amp; mastering processors with real-time **Frequency Clash Advisor** and **Web Audio Groove &amp; Camelot Scale Preview**. |
| **Suno v6 Engine &amp; Studio Bridge** | **Stem-Layer Mode**, v6 sliders (`Weirdness`, `Style Influence`, `Variety`, `Max Mode`), Top-5 Token indicator, **EP Pack**, and instant 1-click **Invia a Suno** (`suno.com/create`). |
| **Ableton Live Bridge (TCP :9877)** | 1-click Remote Script installer, Suno Audio Stem tracks, **MIDI tracks &amp; native instruments**, **EQ/Comp/Limiter Mix &amp; Mastering chains**, and **Envelopes/Automations**. |
| **Self-Learning Memory &amp; QLoRA Fine-Tuning** | **👍 / 👎 Feedback** + Cloudflare Community Sync + 1-click `producer-pro` Modelfile builder + **ChatML `.jsonl`** export for local QLoRA training (`TRAIN_QLORA.bat`). |

---

## Architecture

```mermaid
flowchart LR
  UI["Dark Studio React 19 UI\n(Chat, Racks, WebAudio, Clash Advisor)"] --> IPC["Electron Preload\nTyped contextBridge"]
  IPC --> Main["Electron Main Process\n(Splash + Window + Bridges)"]
  Main --> Ollama["Local Ollama Engine\n(producer-ai-pro / producer-ai)"]
  Main --> Brain["Deterministic Producer Brain\n& Sound Engineer Rules"]
  Brain --> Output["Suno v6 / Udio Prompt\n+ Stems + EP Pack + QLoRA JSONL"]
  Output -->|1-Click Instant Autofill| SunoBridge["Integrated Suno Studio Bridge\n(suno.com/create)"]
  UI -->|TCP :9877 + MIDI + Mix + Envelopes| Ableton["Ableton Live Bridge\n(Drum Rack, Operator, Wavetable, Drift,\nEQ Eight, Glue Comp, Limiter)"]
  Ollama --> Brain
```

---

## Quick Start

### Prerequisites
- **Node.js 22+**
- **Ollama** installed locally ([ollama.com](https://ollama.com))
- *(Optional)* **Ableton Live** (install the Remote Script in 1 click from tab **5. Ableton Live → Installa Remote Script**)

### Run in Development
```bash
npm install
npm test
npm run dev
```

### Windows One-Click Test &amp; Portable Launch
Double-click **`TEST_FUNZIONALITA.bat`** to run all 34 tests, TypeScript checks, production build, and launch the desktop app.

### Create or Update the Local AI Model (`producer-ai` / `producer-ai-pro`)
```bash
ollama pull hf.co/XHToken/Spark-X2.6-4B-GGUF:Spark-X2.6-4B-Q4_K_M.gguf
ollama create producer-ai -f Modelfile.producer-ai
```
*(Or use **`TRAIN_QLORA.bat`** / **`AGGIORNA_MODELLO_DA_CLOUD.bat`** or click **"Crea / Aggiorna producer-pro"** directly inside the app's Ollama modal.)*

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
- **[Guida Modelli AI Locali &amp; Modelfile](docs/GUIDA_MODELLO_OLLAMA.md)** — Istruzioni passo-passo per creare `producer-ai`, `producer-ai-pro` (QLoRA) ed esportare dataset per RTX 4060.
