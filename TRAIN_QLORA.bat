@echo off
setlocal
cd /d "%~dp0"
echo ============================================================
echo   PRODUCER ELECTRO - QLoRA Trainer per RTX 4060 (8 GB)
echo ============================================================
echo.

echo [1/4] Genero il dataset completo da tutti i database...
call npm run build:qlora-dataset
if errorlevel 1 (
  echo [ERRORE] Generazione dataset fallita.
  pause
  exit /b 1
)

if not exist ".venv-qlora\Scripts\python.exe" (
  echo.
  echo [2/4] Creo ambiente Python dedicato .venv-qlora...
  python -m venv .venv-qlora
  if errorlevel 1 (
    echo [ERRORE] Python 3.11+ non trovato.
    pause
    exit /b 1
  )
  echo Installo PyTorch CUDA + transformers + peft + trl + bitsandbytes...
  .venv-qlora\Scripts\python.exe -m pip install --upgrade pip
  .venv-qlora\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cu124
  .venv-qlora\Scripts\python.exe -m pip install "transformers==4.57.1" datasets "peft==0.15.2" "trl==0.16.1" bitsandbytes accelerate sentencepiece protobuf "huggingface-hub<1.0" gguf
) else (
  echo [2/4] Ambiente .venv-qlora pronto.
)

echo.
echo [3/4] Avvio Training QLoRA su Llama-3.2-3B-Instruct (producer-ai-pro, 3 epoche)...
.venv-qlora\Scripts\python.exe scripts\train_producer_qlora.py --model unsloth/Llama-3.2-3B-Instruct --epochs 3
if errorlevel 1 (
  echo [ERRORE] Training QLoRA fallito.
  pause
  exit /b 1
)

echo.
echo [4/5] Converto il modello QLoRA in GGUF Q8_0 (compatibile Ollama Windows)...
if not exist "models\llama.cpp-tools\convert_hf_to_gguf.py" (
  git clone --depth 1 --filter=blob:none --sparse https://github.com/ggml-org/llama.cpp.git models\llama.cpp-tools
  git -C models\llama.cpp-tools sparse-checkout set --no-cone "/*.py" "/gguf-py/" "/conversion/"
)
.venv-qlora\Scripts\python.exe models\llama.cpp-tools\convert_hf_to_gguf.py models\producer-ai-pro-merged --outfile models\producer-ai-pro-q8_0.gguf --outtype q8_0
if errorlevel 1 (
  echo [ERRORE] Conversione GGUF fallita.
  pause
  exit /b 1
)

powershell -NoProfile -Command "(Get-Content 'Modelfile.producer-ai-pro') -replace 'FROM \./models/producer-ai-pro-merged','FROM ./models/producer-ai-pro-q8_0.gguf' | Set-Content 'Modelfile.producer-ai-pro' -Encoding UTF8"

echo.
echo [5/5] Registro il modello "producer-ai-pro" in Ollama...
ollama create producer-ai-pro -f Modelfile.producer-ai-pro
echo.
echo ============================================================
echo   COMPLETATO! Seleziona "producer-ai-pro" in Producer Electro!
echo ============================================================
pause
