# Manuale Completo di Producer Electro

**Producer Electro** è una workstation desktop per Windows e macOS progettata in stile **Dark Hardware DAW** per creare prompt professionali ad altissima densità destinati a **Suno v6** e **Udio**.

---

## 1. Titlebar DAW & Scorciatoie Globali

| Scorciatoia | Azione |
| :--- | :--- |
| **`Ctrl + G`** (`Cmd + G` su Mac) | Genera il prompt con il motore attivo |
| **`Ctrl + 1 .. 4`** | Passa rapidamente tra i 4 Rack (*Genre*, *Instruments*, *Mix*, *Arrangement*) |
| **`Spazio`** *(fuori dai campi testo)* | **Tap Tempo** dal vivo sui BPM con LED visivo nella titlebar |

---

## 2. Barra Studio Superiore (`StudioHeader`)

- **Target Engine (`Suno AI` | `Udio`):** adatta sintassi, densità dei tag e struttura. In modalità Suno puoi scegliere il limite caratteri (`200`, `500`, `1000` per Suno v4.5/v6).
- **Generation Mode (`Ollama AI` | `Instant`):**
  - **Ollama AI:** usa il modello locale (`producer-ai`, `producer-pro`, ecc.) arricchito dai tuoi *Gold Examples*.
  - **Instant:** motore deterministico a 0 ms, utile offline senza GPU.
- **Pill Ollama:** mostra stato (Verde = attivo, Ambra = standby, Rosso = non installato) e apre il gestore modelli.
- **Pro Presets:** 14 setup completi da studio (*Berghain 4AM*, *Ibiza Sunset Deep*, *King Tubby Tape Dub*, *ASOT 138 Uplifting*, *Anatolian Desert Organic*, ecc.).
- **A/B Compare & History:** salva, confronta due varianti fianco a fianco e ricarica vecchie sessioni.

---

## 3. Rack 1 — Genre & Core Architecture

- **Sonic DNA & Clona Vibe da Reference:**
  - Clicca uno dei **20 producer** pre-caricati (**Ben Böhmer**, **Carl Cox**, **Tale Of Us**, **Charlotte de Witte**, **Black Coffee**, **King Tubby**, **Armin van Buuren**, **Infected Mushroom**, **Basic Channel**, **Daft Punk**, ecc.) oppure scrivi qualsiasi artista/traccia di riferimento e premi **Traduci Sound**.
  - L'app imposta automaticamente genere, blend, BPM, tonalità, groove, strumenti, mix e concept tecnico **senza inserire alcun nome d'artista** nel prompt finale.
- **5 Pilastri & 47 Sottogeneri:** House (15), Techno (10), Dub (8), Trance (10), Fusion (4).
- **Dynamic Genre Blender:** attiva il toggle per fondere il sottogenere primario con un secondo sottogenere qualsiasi (slider `10%–90%` con calcolo automatico del BPM pesato).
- **Tempo (BPM) + Preview Web Audio:** slider, input numerico, *Tap Tempo*, *Auto BPM* e pulsante **▶ Groove / Stop** per ascoltare dal vivo cassa, clap/rim e charleston nel *Groove Feel* scelto.
- **Key · Camelot Wheel + Ascolto Scala:** ogni tonalità mostra il codice Camelot (`A minor · 8A`, `F minor · 4A`) e le chiavi compatibili per DJ set; premi **🔊 Ascolta** per sentire pad + sub-bass nella scala selezionata.
- **Energy, Track Length (`Teaser`, `Radio`, `Club`, `Extended`), 36 Moods** e **Track Concept** con **Idea Spark (3 AI)** che genera 3 concept diversi su misura.

---

## 4. Rack 2 — Hardware & World Instrument Rack

- **Active Signal Chain (Drag & Drop):** gli strumenti selezionati mostrano l'ordine di priorità (`#1`, `#2`, `#3`...) che puoi **riordinare trascinandoli**: i primi elementi ricevono peso massimo in Suno v6 e Udio.
- **Ruoli per strumento:** assegna inline `Lead`, `Bass`, `Pad/Atmos`, `Arp/Pluck`, `Rhythm/Perc`, `FX/Texture` o `Vocal`.
- **AI Smart Select (Genere/Mood/Tema):** seleziona automaticamente 5–7 strumenti dal catalogo mondiale in base a tutte le tue selezioni correnti.
- **255+ Strumenti in 10 Categorie + Custom Unit:** ricerca istantanea per nome, tag o origine geografica, più aggiunta manuale di hardware/suoni personalizzati.

---

## 5. Rack 3 — Mix & Mastering Console

- **Mix & Frequency Clash Advisor (Live):** analizza in tempo reale i tuoi strumenti e moduli attivi segnalando rischi di fase sotto i 120 Hz, assenza di Sidechain tra Kick e Bass, riverberi troppo invasivi su voci Dub, o mancanza di *True Peak Ceiling* a `-6 LUFS`.
- **15 Moduli con interruttore Active / Bypass:** solo i moduli accesi entrano nel prompt (nessun effetto in bypass viene mai inventato). Include *Sidechain*, *Sub Mono*, *Kick Character*, *Bass Texture*, *Stereo Width*, *Mid/Side Matrix*, *Reverb Engine*, *Delay Matrix*, *Bus Compression*, *Transient Shaper*, *Saturation*, *Loudness LUFS*, *True Peak Ceiling dBTP*, *Spectral Tilt* e *Medium/Era*.

---

## 6. Rack 4 — Arrangement, Vocals & FX

- **Curva Energetica & Sezioni:** attiva/disattiva `Intro`, `Build-up`, `Drop 1`, `Breakdown`, `Build-up 2`, `Drop 2`, `Outro` regolandone l'intensità (`1–10`).
- **Vocal Mode:** `Instrumental`, `Vocal Hooks` o `Full Lyrics`, con **Stile Vocale**, **Cori** (*Gospel House, Ethereal Trance, Dark Gregorian, Dub Harmony, Rave Crowd*), **Mix di Lingue** (primaria + secondaria), **Vocal Chops**, **14 Vocal FX** e **16 Instrumental FX**.
- **AI Lyrics Spark (3 Scelte):** genera 3 proposte diverse di testi/hook con metatag in base a tutte le selezioni fatte finora, cliccabili in 1 secondo per riempire *Custom Lyrics / Hook Lines*.

---

## 7. Output Console & Self-Learning

- **Track Title + Copy Title:** titolo pronto da incollare su Suno/Udio.
- **Zona Peso Massimo (Primi 5 Token):** evidenzia i primi 5 descrittori dello *Style Prompt* (quelli con peso algoritmico maggiore).
- **Arrangement & Metatags / Lyrics + Exclude Prompt + Cover Art Prompt:** ciascuno con copia rapida.
- **Suno Extend & Release / EP Pack:**
  - **Extend Drop 2 / Extend DJ Outro:** genera i tag di continuazione mantenendo invariato lo *Style Prompt*.
  - **Release / EP (3x):** genera in 1 click **Original Club Mix**, **Dub / Instrumental Version** e **Radio Edit** esportabili insieme in `.md`.
- **Self-Learning Memory:** vota **👍 Funziona (Impara)** per salvare il prompt nei *Gold Examples* locali (usati automaticamente da `producer-ai`, `Idea Spark`, `AI Lyrics Spark` e `producer-pro`), oppure **Dataset QLoRA .jsonl** per esportare il dataset di addestramento.
