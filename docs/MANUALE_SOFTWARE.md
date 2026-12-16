# Manuale Completo di Producer Electro

**Producer Electro** è una workstation desktop per Windows e macOS progettata in stile **Dark Hardware DAW** per creare prompt ad altissima densità destinati a **Suno v6** / **Udio**, sintetizzare **audio WAV 48kHz in locale con `acestep.cpp`**, addestrare **modelli LoRA audio personalizzati in 1 clic** da tracce WAV illimitate e pilotare **Ableton Live** (Audio Clips, MIDI, Strumenti nativi, Mix/Mastering e Automazioni) tramite il modello locale **`producer-ai-pro`**.

---

## 1. Titlebar DAW & Scorciatoie Globali

| Scorciatoia | Azione |
| :--- | :--- |
| **`Ctrl + G`** (`Cmd + G` su Mac) | Genera il prompt con il motore attivo |
| **`Ctrl + 1 .. 6`** | Passa rapidamente tra i 6 Rack (*Genre*, *Instruments*, *Mix*, *Arrangement*, *Ableton Live*, *ACE-Step Audio*) |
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

- **Sonic DNA & Clona Vibe da Reference (50 Artisti Mondiali):**
  - Clicca uno dei **50 producer di riferimento mondiale** pre-caricati (**Anyma**, **Keinemusik**, **Fred again..**, **Bicep**, **Amelie Lens**, **Adam Beyer**, **Sara Landry**, **ARTBAT**, **Adriatique**, **Stephan Bodzin**, **Dom Dolla**, **John Summit**, **FISHER**, **Ben Böhmer**, **Carl Cox**, **Tale Of Us**, **Charlotte de Witte**, **Black Coffee**, **King Tubby**, **Basic Channel**, ecc.) oppure scrivi qualsiasi artista/traccia di riferimento e premi **Traduci Sound**.
  - L'app imposta automaticamente genere, blend, BPM, tonalità, groove, strumenti, mix e concept tecnico **senza inserire alcun nome d'artista** nel prompt finale.
- **5 Pilastri & 47 Sottogeneri + `TOP_HITS_DATABASE`:** House (15), Techno (10), Dub (8), Trance (10), Fusion (4).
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

- **Curva Energetica & Sezioni:** attiva/disattiva `Intro`, `Build-up`, `Drop 1`, `Breakdown`, `Build-up 2`, `Drop 2`, `Outro` regolandone l'intensità (`1–10`), più **Stile di Intro (`IntroStyle`)** (`Auto (Varia Ogni Volta)` o 7 aperture distinte anti-ripetizione). Enforces parentesi quadre `[...]` per tutti i tag strumentali così Suno non canta le indicazioni di arrangiamento.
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

---

## 8. Producer AI Command Chat + Voce Neurale HD (Prima Pagina)

Sempre visibile in cima alla schermata principale, senza dover aprire finestre esterne:
- **Controllo Autonomo in 2 Passi (Check + Conferma):** scrivi al tuo modello locale (`producer-ai-pro` / `producer-ai`) cosa vuoi produrre (es. *"Melodic Techno a 126 BPM scura per club"*). Il modello seleziona fisicamente Genere, BPM, Key, Energy, strumenti, FX e Mix nei vari Rack, poi **attende la tua conferma** prima di generare con titolo stile release Beatport e tasto **`Conferma e Genera Prompt Suno`**.
- **Costruzione Diretta in Ableton + Trasferimento WAV ACE-Step:** chiedi alla chat di creare tracce MIDI, caricare strumenti nativi (`Drum Rack`, `Operator`, `Wavetable`, `Drift`, `Simpler`), effetti (`Auto Filter`, `Echo`, `Reverb`, `Saturator`, `EQ Eight`, `Glue Compressor`, `Utility`), **automazioni sulle clip**, oppure *"Trasferisci il WAV generato in Ableton e lavoraci con gli strumenti DAW"*.
- **Voce Neurale HD (Online):** attiva **Voce HD** e scegli una voce naturale italiana/inglese (`Giuseppe`, `Isabella`, `Diego`, `Elsa`, `Andrew`, `Ava`) per ascoltare risposte fluide ad alta fedeltà.

---

## 9. Suno v6 Engine Controls, Stem-Layer Mode & Suno Studio Bridge

- **Suno v6 Engine Controls** (nel Rack *Arrangement & Vocals*): configura **Vocal Gender** (`Auto / Male / Female`), **Duration** (`Auto` o `1:00–8:00`), **Max Mode**, **Weirdness** (`0–100%`), **Style Influence** (`0–100%`), **Variety** (`0–100%`) e **Personalize**, con pulsante **Auto-Tune da Genere**.
- **Suno Stem-Layer Mode** (sopra *Generate Prompt*): isola un singolo livello alla volta (`Full Mix`, `Kick & Sub`, `Drums & Perc`, `Bassline`, `Lead / Arp`, `Pad / Atmos`, `Vocals / Choir`, `FX & Risers`), inserendo automaticamente gli strumenti opposti nell'*Exclude Prompt*.
- **Invia a Suno (Bridge Integrato):** apre `suno.com/create` in una finestra Electron dedicata (dove accedi col tuo account Suno) e compila automaticamente *Custom Mode*, *Title*, *Style of Music*, *Lyrics*, *Exclude Styles*, *Vocal Gender* e gli slider.

---

## 10. Rack 5 — Ableton Live Studio Bridge (MIDI, Mix/Master Nativo & Automazioni)

1. Clicca **Installa Remote Script** per copiare `ProducerElectroAbleton` nella cartella *User Remote Scripts* di Ableton Live (compatibile anche con `ahujasid/ableton-mcp` sulla porta `9877`, **senza bisogno di Max for Live**).
2. In Ableton Live vai in **Settings > Link, Tempo & MIDI > Control Surface** e seleziona `ProducerElectroAbleton`.
3. Torna in Producer Electro, clicca **Connetti Ableton**, poi **Costruisci Sessione, MIDI & Mastering in Ableton Live**:
   - Imposta il **BPM** del progetto.
   - Crea le **tracce Audio** per gli stem Suno selezionati.
   - Genera **4 tracce MIDI nella tua Key** (`PE Drums` + `Drum Rack`, `PE Sub & Bass` + `Operator`, `PE Pad / Chords` + `Wavetable`, `PE Lead / Arp` + `Drift`).
   - Carica la **Catena Mix & Mastering Nativa Ableton** dalle tue selezioni (`Compressor` Sidechain, `Echo`, `Reverb` sulle tracce; `Utility`, `EQ Eight`, `Saturator`, `Glue Compressor`, `Limiter` sul Master).

---

## 11. Cervello da Ingegnere del Suono & Mastering

Il modello locale (`producer-ai` / `producer-pro`) integra regole tecniche da ingegnere del suono per consigli, mix e automazioni:
- **Sub & Fase:** sub-bass mono `< 120 Hz` (`Utility Bass Mono` + `M/S Side HPF`).
- **Kick/Bass Pocket:** separazione di `2–4 dB` sulla fondamentale del kick (`50–65 Hz`) + Sidechain sincronizzato al BPM (`1/16 = 60000 / (BPM × 4) ms`).
- **Pulizia Spettrale:** controllo `200–400 Hz` (mud zone), presenza `2.5–4.5 kHz` e aria `> 10 kHz`.
- **Gain Staging & LUFS:** `-6 dBFS` pre-master headroom, `Glue Compressor` (`10–30 ms` attack, `1–3 dB GR`), target `-6/-8 LUFS` (`-0.3 dBTP`) Club o `-10/-12 LUFS` (`-1.0 dBTP`) Streaming.

---

## 12. Rack 6 — ACE-Step.cpp Audio Locale (Generazione WAV Offline + Ponte `producer-ai-pro`)

Nel tab **`6. ACE-Step Audio`** puoi generare musica audio reale **WAV 48kHz** 100% offline sulla tua GPU/CPU usando `acestep.cpp` gestito automaticamente in background:

1. **Setup in 1 Clic con Barre di Avanzamento & Reload Automatico:**
   - Premi **`Installa Tutto ACE-Step (Binario + Core)`** (oppure i pulsanti singoli **`Solo Binario C++`** e **`Solo Modelli Core`**) per compilare `ace-server.exe` e scaricare i modelli `.gguf` con barra di avanzamento in tempo reale e spunte verdi di verifica.
   - Una volta completati binario e modelli Core, il software avvia il server in background ed esegue automaticamente un **reload dell'interfaccia** tornando direttamente sul tab **ACE-Step Audio** pronto per creare in locale.
   - Facoltativamente scarica **`+ Base`** (`1.6 GB`) per i task *Lego / Extract / Complete* e **`+ LM 1.7B`** (`1.9 GB`) per il Chain-of-Thought musicale a 5Hz.
   - Scegli in modo permanente la cartella di salvataggio con **`Scegli Destinazione WAV`**.
2. **Input Live da Producer-AI Pro → ACE-Step:**
   - Il riquadro mostra in tempo reale (e rende modificabili al volo) **`Prompt Stile / Sound Design (caption)`** e **`Metatags Struttura & Testo (lyrics)`** generati da `producer-ai-pro`.
   - Se non hai ancora generato un prompt, premi **`Genera con Producer-AI Pro`** direttamente dentro il pannello ACE-Step.
   - In **Modalità Strumentale**, Producer Electro invia automaticamente `lyrics: "[Instrumental]"` (forzando `vocal_language = "unknown"` in `acestep.cpp` per evitare voci casuali) e **inietta i metatags strutturali `[Intro / Build-up / Drop / Breakdown / Outro]` dentro la `caption`** (`Inietta metatags nella Caption`).
   - La spunta **`Blocca Caption esatta di Producer-AI Pro`** invia `use_cot_caption: false` al 5Hz LM, garantendo che i parametri creativi e sonori scelti nel Rack non vengano alterati.
3. **Tutte le 6 Modalità Supportate:**
   - **`Text2Music`**, **`Cover / Remix`** (+ `cover-nofsq` per libertà stilistica), **`Repaint`** (rigenerazione selettiva da secondo X a secondo Y), **`Lego Stem`** (aggiunta strumento su base), **`Extract Stem`** (estrazione traccia isolata) e **`Complete / Extend`** (estensione brano), con **Reference Timbrica (`ref_audio`)**, **Solver DiT** e selezione **Modello LoRA / LoKR** (`adapter_scale 0.00–1.50`).
4. **Trasferimento Diretto in Ableton Live:**
   - A fine sintesi puoi ascoltare il WAV nel player integrato, esportarlo con **`Salva WAV con nome...`** o premere **`Trasferisci WAV in Ableton & Lavora con Strumenti DAW`** per caricare la Audio Clip warpata al BPM + catene Mix/Master native + 4 tracce MIDI companion in tonalità.

---

## 13. Dataset WAV Illimitato & 1-Click LoRA Trainer (RTX 4060 8 GB Safe)

Sempre dentro il tab **`6. ACE-Step Audio`**, la sezione **`Dataset WAV Illimitato & 1-Click ACE-Step LoRA Trainer`** ti permette di addestrare il generatore audio sul tuo sound personale o catalogo musicale:

1. **Caricamento Senza Limiti:**
   - **`Carica Tracce WAV / Audio (Illimitate)`**: seleziona qualsiasi quantità di file `.wav`, `.flac`, `.mp3`, `.ogg`, `.m4a`, `.aiff` anche in più batch successivi.
   - **`Scansiona Intera Cartella (Ricorsivo)`**: importa intere librerie incluse tutte le sottocartelle, senza alcun tetto massimo al numero di brani.
2. **Analisi Automatica Completa dei Dati Musicali:**
   - Per ogni brano vengono estratti **BPM**, **Tonalità (`Key/Scale` via chroma FFT / `librosa`)**, **Durata**, **Sample Rate / Bit Depth**, **RMS / Peak dBFS**, **Dynamic Range**, **Spectral Centroid Hz**, **Brightness** e **Energy**.
   - Viene generata automaticamente la **`caption` tecnica** combinando trigger tag, stile base e misure reali del file; puoi comunque correggere BPM, Key, stato Strumentale o Caption direttamente in tabella.
3. **Addestramento Autonomo con Un Solo Tasto (`1-Click: Analizza + Dataset + Addestra Modello LoRA`):**
   - Libera in automatico la VRAM della GPU chiudendo modelli Ollama caricati e `ace-server`.
   - Costruisce i file sidecar `.txt` e `dataset.json` compatibili con `koda-dernet/Side-Step` (usando hardlink zero-consumo-disco dove possibile).
   - Al primo avvio clona `Side-Step`, crea `.venv-sidestep` CUDA 12.8 e scarica il checkpoint PyTorch `ACE-Step/Ace-Step1.5`.
   - Esegue **Preprocessing VAE** -> (opzionale **Analisi Fisher PP++**) -> **Addestramento `LoRA` / `LoKR` / `DoRA` / `LoHA` / `OFT`** ottimizzato per **8 GB VRAM** (`batch-size 1`, `grad-accum 4`, `gradient-checkpointing`, `offload-encoder`, `adamw8bit`, `chunk-duration 60`).
   - Copia l'adapter finito in `acestep/adapters/<nome>`, riavvia `ace-server` e lo seleziona automaticamente per la tua prossima generazione audio!

---

## 14. Auto-Installazione `producer-ai-pro` & Addestramento QLoRA Continuo

- **Download Automatico al Primo Avvio:** quando Ollama è attivo all'avvio di Producer Electro e `producer-ai-pro` non è ancora presente, l'app lo scarica e lo registra automaticamente dalla GitHub Release `v1.0.0`.
- **Addestramento Continuo (`TRAIN_QLORA.bat`):** ricostruisce l'intero dataset unificato (`1.092+` esempi tra stili mondiali, *Top Hits*, ingegneria del suono e tuoi *Gold Examples* locali) e **riprende l'addestramento dall'adapter LoRA precedente**, evolvendo `producer-ai-pro` nel tempo senza cancellare o dimenticare il know-how già acquisito.
- **Test & Avvio Rapido (`TEST_FUNZIONALITA.bat`):** verifica tutti i **52 test automatici**, TypeScript check e build prima di avviare il software desktop.

---

## 15. ACE Music V1 Flash (2B Looped · 48kHz Streaming + Notazione ABC)

Nel tab **`6. ACE-Step Audio`** puoi commutare il selettore in alto da **`ACE-Step 1.5 (acestep.cpp)`** a **`ACE Music V1 Flash (2B Looped)`**:

1. **Quando usare ACE Music V1 Flash vs ACE-Step 1.5:**
   - Usa **ACE Music V1 Flash** per generare interi brani **48kHz stereo** (fino a 10 minuti) con massima qualità vocale, aderenza al prompt di `producer-ai-pro` e **partitura ABC** opzionale (spunta *Genera prima la partitura musicale in notazione ABC*).
   - Usa **ACE-Step 1.5** quando vuoi **Stems (`Lego`, `Extract`)**, **`Cover / Remix` diretto da WAV**, **`Repaint`** o i tuoi **modelli LoRA/LoKR** addestrati dal Trainer.
2. **Installazione e Avvio Servizio (`127.0.0.1:23765`):**
   - Premi **`Installa ACE Music V1 Flash (1-Click)`** (mostra la barra di avanzamento) e poi **`Avvia Flash (:23765)`**.
   - Prima della generazione, Producer Electro libera automaticamente la VRAM GPU di Ollama e `ace-server` così la **RTX 4060 (8 GB)** viene dedicata interamente a Flash.
   - Il file `.wav` risultante si ascolta nel player integrato e si può inviare direttamente in **Ableton Live**.

---

## 16. Generatore Immagini & Cover Art (Locale RTX GPU + Cloud Personale Privato)

Producer Electro genera automaticamente copertine quadrate per i tuoi brani/EP in due punti:

1. **Dall'Output Console (sotto `Cover Art Prompt`):**
   - Modifica se vuoi il prompt visivo creato dal software e clicca **`Genera Cover Art`**.
   - **Motore Locale Illimitato (`Locale RTX GPU · SDXL-Turbo`):** clicca **`Installa Motore Locale (~3.5 GB)`** la prima volta; genera copertine 100% offline sulla tua GPU con **zero limiti giornalieri**.
   - **Motore Cloud Personale (`BYOK — Solo sul tuo PC`):** clicca **`Cloud Keys`** e scegli:
     - **Cloudflare AI (`flux-1-schnell`)**: inserisci il tuo **Cloudflare Account ID** e **Workers AI Token** (circa ~40 immagini/giorno gratis sul tuo account personale).
     - **Hugging Face (`FLUX.1-schnell`)**: inserisci il tuo `HF Token`.
     - **OpenAI / Custom API**: inserisci Endpoint, Modello (`dall-e-3` / `gpt-image-1`) e API Key.
   - Tutte le chiavi restano **esclusivamente sul tuo PC** (`localStorage` o file locale privato `%APPDATA%\producer-electro\cover-cloud.json`), mai pubblicate su GitHub.
2. **Dalla Producer AI Chat:**
   - Scrivi direttamente in chat richieste come *"crea una copertina cyberpunk neon per questa traccia"* o *"genera un'immagine dark minimal techno"*: la chat genera la Cover Art usando il motore scelto e la mostra in anteprima con il tasto **`Salva PNG`** (salva anche nella cartella `Documents/Producer Electro/Cover Art`).
