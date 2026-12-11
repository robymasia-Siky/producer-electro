# Guida Completa ai Modelli AI Locali (`producer-ai` & `producer-pro`)

Questa guida spiega come installare, creare e personalizzare il motore AI locale di **Producer Electro** tramite **Ollama** (100% offline, zero costi API, compatibile con GPU NVIDIA da 8 GB VRAM come la RTX 4060 e Apple Silicon).

---

## 1. Prerequisiti: Installazione Ollama

1. Scarica e installa **Ollama** dal sito ufficiale: [ollama.com](https://ollama.com).
2. Verifica da terminale (PowerShell / Terminale macOS) che funzioni:
   ```bash
   ollama --version
   ```

---

## 2. Creazione del Modello Dedicato `producer-ai`

Il file [Modelfile.producer-ai](../Modelfile.producer-ai) incluso nella root del progetto costruisce un modello specializzato su base **Spark-X2.6-4B (Q4_K_M)** (~3,5 GB, gira al 100% in GPU su 8 GB VRAM) con modalità thinking disattivata (`/no_think`) per risposte JSON rapide e pulite.

### Comandi da eseguire nella cartella del progetto:
```bash
# 1. Scarica il modello base GGUF da Hugging Face
ollama pull hf.co/XHToken/Spark-X2.6-4B-GGUF:Spark-X2.6-4B-Q4_K_M.gguf

# 2. Crea il modello personalizzato "producer-ai"
ollama create producer-ai -f Modelfile.producer-ai

# 3. Verifica che sia presente in lista
ollama list
```

### Cosa contiene `Modelfile.producer-ai`
- `FROM hf.co/XHToken/Spark-X2.6-4B-GGUF:Spark-X2.6-4B-Q4_K_M.gguf` — base compatta ad alta precisione strutturale.
- `PARAMETER temperature 0.65` / `top_p 0.9` / `repeat_penalty 1.1` — bilancia creatività musicale e rispetto rigoroso dello schema JSON.
- `PARAMETER num_ctx 8192` — finestra di contesto ampia per ricevere tutte le selezioni del rack + Gold Examples.
- `SYSTEM """/no_think ..."""` — istruzioni da Producer & Mastering Engineer con divieto di blocchi `<think>` e nomi di artisti.

> **Nota API:** Producer Electro invia anche `think: false` nelle chiamate `/api/chat` per i modelli `producer-ai`, `producer-pro`, `spark`, `qwen3` e `deepseek`, evitando qualsiasi blocco sulla grammatica JSON.

---

## 3. Creazione in 1 Click di `producer-pro` (con i tuoi Gold Examples)

Man mano che usi l'app e promuovi i tuoi prompt migliori con **👍 Funziona (Impara)**:

1. Clicca sul pill di **Ollama** nella barra superiore dell'app.
2. Nel riquadro **Motore Dedicato: `producer-pro` (RTX 4060)** clicca **Crea / Aggiorna `producer-pro`**.
3. L'app genera automaticamente un `Modelfile` che parte da `producer-ai`, vi integra i tuoi migliori **6 Gold Examples** e registra `producer-pro:latest` in Ollama selezionandolo subito come motore attivo.

---

## 4. Altri Modelli Consigliati per GPU da 8 GB VRAM (es. RTX 4060)

Dall'interno del modale Ollama dell'app puoi anche scaricare in 1 click:
- **`qwen2.5:7b`** *(~4,7 GB VRAM)* — eccellente su JSON complessi, Suno/Udio e testi multilingua.
- **`llama3.1:8b`** *(~4,9 GB VRAM)* — ottimo equilibrio tra creatività e struttura.
- **`gemma2:9b`** *(~5,4 GB VRAM)* — molto forte su testi evocativi e atmosfere.

---

## 5. Fine-Tuning QLoRA su RTX 4060 (Livello Avanzato)

1. Nella **Output Console**, clicca **Dataset QLoRA .jsonl** per esportare il file in formato **ChatML** (`messages: system / user / assistant`), che unisce il database base (Elettronica + Reggae/Dub) a tutti i tuoi prompt promossi con 👍.
2. Addestra un adattatore **QLoRA 4-bit** con [Unsloth](https://github.com/unslothai/unsloth) su `Qwen2.5-7B` o `Llama-3.1-8B` (circa 45–90 minuti per 500–1.000 esempi su RTX 4060 8 GB).
3. Esporta in `.gguf` (`Q4_K_M`) e importalo in Ollama con:
   ```bash
   ollama create mio-producer-custom -f Modelfile
   ```

---

## 6. Conoscenze da Ingegnere del Suono & Ableton Bridge nel Modello

Sia `Modelfile.producer-ai` che il generatore 1-click di `producer-pro` (e la **Producer AI Command Chat**) integrano ora le regole di **Sound Engineering & Mastering**:
- Calcolo automatico del rilascio Sidechain in millisecondi in base al BPM (`1/16 = 60000 / (BPM × 4) ms`).
- Coerenza di fase del Sub-Bass (`< 120 Hz` mono con `Utility` e filtro passa-alto sul canale Side).
- Gestione headroom (`-6 dBFS`), compressione bus (`Glue Compressor`), saturazione armonica (`Saturator`) e target LUFS / True Peak (`-0.3 dBTP` Club vs `-1.0 dBTP` Streaming).
- Pianificazione di **tracce MIDI**, **strumenti nativi Ableton** (`Drum Rack`, `Operator`, `Wavetable`, `Drift`, `Simpler`) e **automazioni su clip** (`Auto Filter Frequency`, `Echo Feedback`, `Reverb Dry/Wet`).
