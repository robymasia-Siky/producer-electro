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
  .venv-qlora\Scripts\python.exe -m pip install transformers datasets peft trl bitsandbytes accelerate
) else (
  echo [2/4] Ambiente .venv-qlora pronto.
)

echo.
echo [3/4] Avvio Training QLoRA (Qwen2.5-3B-Instruct, 3 epoche)...
.venv-qlora\Scripts\python.exe scripts\train_producer_qlora.py --model Qwen/Qwen2.5-3B-Instruct --epochs 3
if errorlevel 1 (
  echo [ERRORE] Training QLoRA fallito.
  pause
  exit /b 1
)

echo.
echo [4/4] Registro il modello in Ollama (producer-qlora)...
ollama create producer-qlora -f Modelfile.producer-qlora
echo.
echo ============================================================
echo   COMPLETATO! Seleziona "producer-qlora" in Producer Electro!
echo ============================================================
pause
