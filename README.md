<div align="center">

<img src="build/icon.png" alt="Producer Electro Logo" width="110" />

# PRODUCER ELECTRO

**Electronic Music AI Studio: Suno v6 Prompt Architect + Local ACE-Step.cpp WAV Generator + Ableton Live Native MIDI, Mix, Mastering &amp; Envelopes — Powered by Local `producer-ai-pro`**

[![Electron](https://img.shields.io/badge/Electron-35-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Ollama](https://img.shields.io/badge/Ollama-100%25_Local-000000?style=for-the-badge&logo=ollama&logoColor=white)](https://ollama.com/)
[![ACE-Step.cpp](https://img.shields.io/badge/ACE--Step.cpp-Beta_Testing-10B981?style=for-the-badge)](https://github.com/ServeurpersoCom/acestep.cpp)
[![Tests](https://img.shields.io/badge/Tests-52%2F52_Passing-10B981?style=for-the-badge)](tests/)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

*Desktop studio software for Windows &amp; macOS designed like a Dark Hardware DAW Rack — turning musical, sound-design, and mastering decisions into surgical prompts &amp; isolated stems for **Suno v6** / **Udio**, local offline **48kHz WAV synthesis via `acestep.cpp`**, and real **WAV Audio Clips, MIDI tracks, native instruments, Mix/Master chains, and Envelopes inside Ableton Live**.*

</div>

---

## Nuove Funzionalità in Fase Beta Testing

> [!IMPORTANT]
> Le seguenti funzionalità avanzate sono appena entrate in **Beta Testing pubblico** sul branch `main`: puoi provarle subito installando l'ultima build o avviando in sviluppo!

### 1. Generatore Audio Locale Offline con `acestep.cpp` (Beta)
Sintetizza file **WAV 48kHz** 100% in locale sulla tua GPU/CPU (zero crediti Suno, zero limiti) tramite il motore C++ GGML `ServeurpersoCom/acestep.cpp` gestito automaticamente in background da **Producer Electro** (Tab **`6. ACE-Step Audio`**):
- **Tutte le 6+ modalità ACE-Step con tasti dedicati:**
  - **`Text2Music`:** genera brani interi WAV direttamente da `stylePrompt`, `arrangementAndLyrics`, BPM, tonalità e durata.
  - **`Cover / Remix` (+ modalità libera `cover-nofsq`):** trasforma un brano audio sorgente (WAV/MP3) nello stile del Rack controllando *Cover Strength* e *Noise Strength*.
  - **`Repaint`:** rigenera o corregge solo una finestra temporale specifica (`Inizio` → `Fine` in secondi) di una traccia esistente.
  - **`Lego Stem`:** aggiunge o genera un singolo strumento/stem (`drums`, `bass`, `synth`, `vocals`, `guitar`, `keyboard`, `percussion`, `strings`, `fx`) sopra una base audio (modello `Base`).
  - **`Extract Stem`:** estrae una traccia isolata (`vocals`, `drums`, `bass`, ecc.) da un file audio esistente (modello `Base`).
  - **`Complete / Extend`:** continua ed estende in modo coerente un brano esistente (modello `Base`).
- **Controlli Studio &amp; RTX 4060 (8 GB VRAM Safe):**
  - Scarica automaticamente i modelli GGUF da Hugging Face (`Serveurperso/ACE-Step-1.5-GGUF`: pacchetto Core 3.5 GB, `+ Base` per Lego/Extract/Complete 1.6 GB, `+ 5Hz LM` opzionale 1.9 GB) e compila `ace-server.exe` in 1 clic con Visual Studio BuildTools/CMake.
  - Selettore **Solver DiT** (`euler`, `dpm3m`, `sde`, `stork4`), **Inference Steps** (`Auto`, `8`, `16`, `32`, `50`) e **Reference Audio Timbrica (`ref_audio`)** opzionale.
  - Prima di ogni sintesi, libera automaticamente la VRAM di Ollama (`keep_alive: 0`) così tutti gli **8 GB della RTX 4060** sono disponibili per ACE-Step.
- **Scelta Destinazione Download WAV &amp; Player Integrato:** seleziona in modo persistente la cartella di salvataggio (**`Scegli Destinazione WAV`**), ascolta subito il brano nel player integrato ed esporta copie con **`Salva WAV con nome...`**.

### 2. Trasferimento Diretto `.wav` Generato → Ableton Live + Lavorazione DAW (Beta)
- **Dal `.wav` di ACE-Step alla sessione Ableton Live in 1 clic (o via Chat AI):**
  - Carica automaticamente il file `.wav` generato come **Audio Clip warpata al BPM del progetto** (`create_audio_clip`) su una traccia dedicata in Ableton Live (`WAV - Titolo`).
  - Inserisce sulla traccia Audio e sul Master le catene native di **Mix &amp; Mastering** (**`Utility`**, **`EQ Eight`**, **`Saturator`**, **`Glue Compressor`**, **`Limiter`**, **`Auto Filter`**) secondo le regole del Rack.
  - *(Opzionale)* Crea in parallelo **4 tracce MIDI companion in tonalità** (**`Drum Rack`**, **`Operator`**, **`Wavetable`**, **`Drift`**) così l'AI e tu potete sovraincidere bassi, top-drums e synth sopra l'audio generato.
  - Supporta il comando diretto nella **Producer AI Command Chat** (es. *"Trasferisci il WAV generato in Ableton e lavoraci con gli strumenti DAW"*) e l'opzione **Auto-Trasferisci in Ableton** a fine generazione.

### 3. Creatività Anti-Ripetizione, 50 Artisti Mondiali &amp; Chat Autonoma con Conferma (Beta)
- **Selettore `Stile di Intro (Apertura Brano)`:** `Auto (Varia Ogni Volta)` + 7 aperture distinte (*Ambient/Drone Swell*, *Melodic Arp*, *Stripped Perc*, *Acid/Modular*, *Vinyl &amp; Dub Splash*, *Vocal Whisper*, *Cold Drop*) con memoria anti-ripetizione e **sole parentesi quadre `[...]`** in modalità strumentale.
- **Database 50 Artisti Mondiali Top del Momento + `TOP_HITS_DATABASE`:** firme sonore di *Anyma*, *Keinemusik*, *Fred again..*, *Bicep*, *Amelie Lens*, *Adam Beyer*, *Sara Landry*, *ARTBAT*, *Adriatique*, *Stephan Bodzin*, *Dom Dolla*, *John Summit*, *FISHER*, *CamelPhat*, *Maceo Plex*, *I Hate Models*, *Indira Paganotto*, *Nico Moreno*, *Disclosure*, *Four Tet*, *Floating Points*, *Overmono*, *Chase &amp; Status*, *Sub Focus*, *Astrix*, *Klangkuenstler*, *Ben Böhmer*, *Carl Cox*, *Tale Of Us*, *Charlotte de Witte*, *Black Coffee*, *King Tubby*, *Scientist*, ecc. (senza nomi artista nei prompt per Suno).
- **Flusso Autonomo in Chat a 2 Step (Check + Conferma):** quando chiedi una traccia o un prompt in chat, il modello imposta fisicamente tutti i tab del Rack (genere, BPM, Key, groove, strumenti, FX, Mix, tema, intro), e ti mostra il tasto **`Conferma e Genera Prompt Suno`** così puoi verificare e modificare prima di generare, con **titoli professionali in stile release Beatport**.
- **Addestramento QLoRA Continuo su Dataset da 1.092+ Esempi + Auto-Download Release:** `npm run build:qlora-dataset` genera **1.092 esempi** completi; [train_producer_qlora.py](scripts/train_producer_qlora.py) riprende automaticamente l'adapter LoRA esistente di `producer-ai-pro` per evolverlo senza perdere la conoscenza precedente; al primo avvio con Ollama attivo l'app scarica automaticamente `producer-ai-pro` dalla GitHub Release `v1.0.0`.

### 4. Analizzatore WAV Illimitato, Ponte Prompt/Metatags `producer-ai-pro` &amp; Trainer LoRA 1-Click (Beta)
- **Ponte Live `producer-ai-pro` → ACE-Step (`text2music`):**
  - Il tab **6. ACE-Step Audio** mostra in tempo reale e rende modificabili **`Prompt Stile (caption)`** e **`Metatags Struttura &amp; Testo (lyrics)`** generati da **`producer-ai-pro`**, con pulsante diretto **`Genera / Rigenera con Producer-AI Pro`**.
  - **Modalità Strumentale Intelligente:** invia automaticamente `lyrics: "[Instrumental]"` (forzando `vocal_language = "unknown"` in `acestep.cpp` per evitare voci indesiderate) e **inietta i metatags strutturali `[Intro / Build-up / Drop / Breakdown / Outro]` nella `caption`** (`| Arrangement: ...`).
  - **Blocco 5Hz LM CoT &amp; Conservazione Adapter:** quando `Usa 5Hz LM CoT` è attivo, preserva fedelmente `adapter`, `adapter_scale`, `solver` e può bloccare la `caption` di `producer-ai-pro` (`use_cot_caption: false`).
- **Dataset WAV/Audio Illimitato (`wavDatasetBuilder.ts` + `analyze_wav_dataset.py`):**
  - Carica **qualsiasi numero di tracce** senza limiti (`.wav`, `.flac`, `.mp3`, `.ogg`, `.m4a`, `.aiff`), con scansione ricorsiva di intere cartelle e sottocartelle.
  - Estrae automaticamente **BPM**, **Key/Scale** (Krumhansl-Schmuckler FFT / `librosa`), **durata**, **sample rate**, **RMS / Peak dBFS**, **Dynamic Range**, **Spectral Centroid Hz** e **Brightness/Energy**, compilando **sidecar `.txt` e `dataset.json`** (con hardlink zero-consumo-disco sullo stesso volume).
- **1-Click Autonomous LoRA / LoKR Trainer (`Side-Step` + RTX 4060 8 GB Safe):**
  - Un solo pulsante **(`1-Click: Analizza + Dataset + Addestra Modello LoRA`)** libera la VRAM di Ollama e `ace-server`, prepara `.venv-sidestep` + checkpoint `ACE-Step/Ace-Step1.5` se assenti, esegue `preprocess` -> `analyze` -> `train` (`batch-size 1`, `grad-accum 4`, `gradient-checkpointing`, `offload-encoder`, `adamw8bit`, `chunk-duration 60`), installa l'adapter (**LoRA**, **LoKR**, **DoRA**, **LoHA** o **OFT**) in `acestep/adapters/` e lo rende subito usabile tramite dropdown + slider **`adapter_scale` (`0.00–1.50`)**.

### 5. Doppio Motore Audio (`ACE-Step 1.5` + `ACE Music V1 Flash`) &amp; Setup con Reload (Beta)
- **Selettore Doppio Motore in Tab 6:** puoi scegliere in qualsiasi momento tra **`ACE-Step 1.5 (acestep.cpp)`** (ideale per Stems `Lego`/`Extract`, `Cover`, `Repaint` e LoRA personalizzate) e **`ACE Music V1 Flash (2B Looped)`** (servizio `:23765` per brani completi **48kHz stereo fino a 10 minuti**, qualità vocale top e generazione opzionale della **partitura ABC**).
- **Installazione 1-Click + Barre di Avanzamento + Reload Automatico:** **`Installa Tutto ACE-Step (Binario + Core)`** e **`Installa ACE Music V1 Flash (1-Click)`** mostrano barre di avanzamento in tempo reale (MB scaricati + compilazione C++), spunte verdi di verifica e ricaricano automaticamente il software sullo stesso tab pronti per generare.

### 6. Generatore Immagini &amp; Cover Art (Locale GPU Illimitato + Cloud Personale) (Beta)
- **Integrato in Output Console (`Cover Art Prompt`) e Producer AI Chat:**
  - Clicca **`Genera Cover Art`** sotto il prompt copertina generato dal software, oppure chiedi direttamente nella **Producer AI Chat** (es. *"crea una copertina neon futuristica per questa traccia"*).
  - **Motore Locale Illimitato (`SDXL-Turbo` su RTX GPU):** 100% offline, zero limiti giornalieri, installabile in 1 click con cpu-offload sicuro per 8 GB VRAM.
  - **Cloud Personale BYOK (Zero Credenziali su GitHub):** configura il tuo account **Cloudflare Workers AI (`flux-1-schnell`)**, **Hugging Face (`FLUX.1-schnell`)** o **OpenAI / Custom API**; le chiavi restano salvate **solo sul tuo PC** (`localStorage` o file privato locale fuori dal repo).

---

## Anteprima del Software (Screenshots)

| Studio Overview &amp; Producer AI Chat | ACE-Step.cpp Audio Locale (Beta) |
| :---: | :---: |
| ![Studio Overview](docs/screenshots/studio-overview.png) | ![ACE-Step Local Studio](docs/screenshots/acestep-local-studio.png) |

| Ableton Live Studio Bridge (Suno Stems &amp; DAW) | 15-Module Mix &amp; Mastering Console + Clash Advisor |
| :---: | :---: |
| ![Ableton Live Studio Bridge](docs/screenshots/ableton-live-bridge.png) | ![Mix & Master Console](docs/screenshots/mix-master-console.png) |

| Arrangement Energy Curve &amp; Suno Output | Studio Splash Screen (Zero Terminali) |
| :---: | :---: |
| ![Suno & Ableton Output](docs/screenshots/suno-ableton-output.png) | ![Producer Electro Splash Screen](docs/screenshots/splash-screen.png) |

---

## Community-Driven Collective Intelligence

> **Più siamo, più diventa intelligente.**  
> *Producer Electro è un software open-source pensato per la community dei producer.*

- **Condivisione Anonima (Opt-In):** quando un prompt suona alla grande su Suno v6, Udio o ACE-Step, premi **👍 Funziona (Impara)** (con conferma visiva di invio al database cloud). La ricetta musicale anonima (genere, BPM, strumenti, mix e struttura — zero dati personali) arricchisce il database collettivo su **Cloudflare Workers + D1**.
- **Sync Cloud:** ogni utente può premere **Sync Cloud** per scaricare i migliori **Gold Examples** votati dalla community e rendere subito più preciso il proprio motore AI locale (`producer-ai-pro` / `producer-ai`).
- **Evoluzione Continua (QLoRA):** più producer usano e votano i prompt, più il dataset collettivo cresce per evolvere il modello **Producer AI Pro**.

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

Grazie all'integrazione tra **Suno Stem-Layer Mode**, **ACE-Step Locale** e **Ableton Live Studio Bridge (`TCP 127.0.0.1:9877`)**, puoi produrre tracce complete in Ableton:

1. **Tracce Finite (`Full Mix`) → Ableton Mastering:** genera una traccia completa su Suno (o un `.wav` offline con **ACE-Step**), portala in Ableton Live e applica la catena di **Mastering nativo** (`EQ Eight`, `Glue Compressor`, `Saturator`, `Limiter`) calibrata sul target LUFS / dBTP del genere.
2. **Linee di Strumenti Isolate (`Stems da Suno / Lego & Extract ACE-Step → Tracce Audio Ableton`):**
   - Dal tab **5. Ableton Live** seleziona gli stem (`Kick & Sub`, `Drums & Perc`, `Bassline`, `Lead / Arp`, `Pad / Atmos`, `Vocals / Choir`, `FX & Risers`) e clicca **`⚡ Suno`** per generare il prompt isolato.
   - Dal tab **6. ACE-Step Audio** puoi generare direttamente file `.wav` in locale (o estrarre/aggiungere tracce con `Extract` e `Lego`) e trasferire il `.wav` in Ableton Live in 1 click.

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
- **Producer AI Command Chat + Voce Neurale HD:** sempre visibile in prima pagina, configura fisicamente tutti i Rack su richiesta, chiede conferma prima di generare, parla con voce naturale (**`msedge-tts`**) e invia piani/WAV direttamente in Ableton.

---

## Key Capabilities Summary

| Module | What It Does |
| :--- | :--- |
| **47 Electronic Subgenres + Fusion Lab** | **House** (15), **Techno** (10), **Dub** (8), **Trance** (10), **Fusion** (4) + **Dynamic Genre Blender** + **`TOP_HITS_DATABASE`**. |
| **50 Worldwide Producer DNA + Translator** | 50 curated global electronic artist signatures (**Anyma**, **Keinemusik**, **Fred again..**, **Ben Böhmer**, **Carl Cox**, **Amelie Lens**, **Charlotte de Witte**, **Dom Dolla**, **Black Coffee**, **King Tubby**, etc.) — **zero artist names** leaked into Suno/Udio prompts. |
| **255+ World Instruments &amp; Drag-and-Drop Priority** | 10 global categories with inline **Mix Roles**, **AI Smart Select** (full-catalog exploration), and **Drag &amp; Drop** ordering. |
| **15-Module Mix &amp; Mastering Console + Clash Advisor** | Active/Bypass processors with real-time **Frequency Clash Advisor** and **Web Audio Groove &amp; Camelot Scale Preview**. |
| **Suno v6 Engine, IntroStyle &amp; Studio Bridge** | **Stem-Layer Mode**, **IntroStyle** anti-repeat selector, square-bracket `[...]` enforcement, **EP Pack**, and instant **Invia a Suno**. |
| **Dual Local Audio Engines (`ACE-Step 1.5` + `ACE Music V1 Flash`) &amp; LoRA Trainer** | Offline 48kHz WAV synthesis (`text2music`, `cover`, `repaint`, `lego`, `extract`, `complete`), **ACE Music V1 Flash** (`:23765` + ABC score), live `producer-ai-pro` Prompt &amp; Metatags bridge, unlimited WAV analyzer &amp; 1-click Side-Step LoRA trainer. |
| **Cover Art Image Studio (Local RTX + Personal Cloud BYOK)** | Generates 1:1 album artwork from **Output Console** or **Producer AI Chat** via unlimited local **SDXL-Turbo** or personal **Cloudflare Workers AI (`flux-1-schnell`) / Hugging Face / OpenAI** keys stored privately on your PC. |
| **Ableton Live Bridge (TCP :9877)** | 1-click Remote Script installer, direct `.wav` clip import (`create_audio_clip`), Suno Audio Stem tracks, **MIDI tracks &amp; native instruments**, **Mix/Master chains**, and **Envelopes**. |
| **Continual QLoRA Training (`1.092+` Examples)** | **👍 / 👎 Feedback** + Cloudflare Community Sync + **`TRAIN_QLORA.bat`** resuming `producer-ai-pro` LoRA adapter + auto-download from GitHub Release `v1.0.0`. |

---

## Architecture

```mermaid
flowchart LR
  UI["Dark Studio React 19 UI\n(Chat, 6 Studio Racks, WebAudio Player)"] --> IPC["Electron Preload\nTyped contextBridge"]
  IPC --> Main["Electron Main Process\n(Splash + Window + Bridges)"]
  Main --> Ollama["Local Ollama Engine\n(producer-ai-pro / producer-ai)"]
  Main --> AceStep["Local ACE-Step 1.5 (:8085)\n& ACE Music V1 Flash (:23765)"]
  Main --> CoverArt["Cover Art Studio\n(Local SDXL-Turbo + Private Cloud BYOK)"]
  Main --> Brain["Deterministic Producer Brain\n& 50-Artist Top Hits Engine"]
  Brain --> Output["Suno v6 / Udio Prompt\n+ Stems + EP Pack + QLoRA JSONL"]
  Output -->|1-Click Instant Autofill| SunoBridge["Integrated Suno Studio Bridge\n(suno.com/create)"]
  AceStep -->|WAV + AI DAW Plan| Ableton["Ableton Live Bridge (:9877)\n(Audio Clips, Drum Rack, Operator,\nWavetable, Drift, EQ Eight, Limiter)"]
  Trainer["Unlimited WAV Analyzer\n+ 1-Click Side-Step LoRA Trainer"] -->|Custom LoRA/LoKR .safetensors| AceStep
  Brain -->|Prompt + Metatags Bridge| AceStep
  UI -->|TCP :9877 + MIDI + Mix + Envelopes| Ableton
  Ollama --> Brain
```

---

## Quick Start

### Prerequisites
- **Node.js 22+**
- **Ollama** installed locally ([ollama.com](https://ollama.com)) — `producer-ai-pro` downloads automatically from GitHub Release `v1.0.0` at startup!
- *(Optional)* **Ableton Live** (install the Remote Script in 1 click from tab **5. Ableton Live → Installa Remote Script**)
- *(Optional — Beta)* **ACE-Step.cpp Audio Engine**: click **`Installa Binario C++`** and **`Scarica Modelli Core`** inside tab **6. ACE-Step Audio**.

### Run in Development
```bash
npm install
npm test
npm run dev
```

### Windows One-Click Test &amp; Launch / QLoRA Continual Training
- Double-click **`TEST_FUNZIONALITA.bat`** to run all **52 tests**, TypeScript checks, production build, and launch the desktop app.
- Double-click **`TRAIN_QLORA.bat`** to rebuild the **1,092-example Master Producer dataset** and continue fine-tuning `producer-ai-pro` on your RTX GPU.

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

- **[Manuale Completo del Software](docs/MANUALE_SOFTWARE.md)** — Guida dettagliata a tutti i 6 Rack, Sonic DNA 50 Artisti, Preview Web Audio, Camelot Wheel, Clash Advisor, **ACE-Step.cpp + Ponte `producer-ai-pro`**, **Dataset WAV Illimitato &amp; 1-Click LoRA Trainer**, EP Pack e scorciatoie DAW.
- **[Guida Modelli AI Locali &amp; Modelfile](docs/GUIDA_MODELLO_OLLAMA.md)** — Istruzioni passo-passo per creare `producer-ai`, `producer-ai-pro` (QLoRA) ed esportare dataset per RTX 4060.
