@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ========================================================
echo   PRODUCER ELECTRO - TEST FUNZIONALITA E AVVIO PORTABLE
echo ========================================================
echo.

echo [1/4] Verifica Node.js e dipendenze...
where node >nul 2>&1
if errorlevel 1 (
    echo [ERRORE] Node.js non trovato nel PATH.
    goto :fail
)
if not exist "node_modules" (
    echo [INFO] Cartella node_modules mancante, eseguo npm install...
    call npm install
    if errorlevel 1 goto :fail
)
echo [OK] Ambiente Node pronto.
echo.

echo [2/4] Esecuzione test unitari e funzionali (npm test)...
call npm test
if errorlevel 1 (
    echo [ERRORE] Uno o piu test funzionali sono falliti.
    goto :fail
)
echo [OK] Tutti i test funzionali superati.
echo.

echo [3/4] Verifica TypeScript Renderer + Electron (npm run lint)...
call npm run lint
if errorlevel 1 (
    echo [ERRORE] Errori di compilazione TypeScript rilevati.
    goto :fail
)
echo [OK] Controllo TypeScript superato con 0 errori.
echo.

echo [4/4] Verifica build produzione Vite + Electron (npm run build)...
call npm run build
if errorlevel 1 (
    echo [ERRORE] Build di produzione fallita.
    goto :fail
)
echo [OK] Build di produzione completata.
echo.

echo [EXTRA] Verifica stato Ollama locale (127.0.0.1:11434)...
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2 -UseBasicParsing; Write-Host '[OK] Ollama attivo e raggiungibile in locale.' } catch { Write-Host '[INFO] Ollama non in esecuzione al momento (verra avviato dall''app o usato fallback).' }"
echo.

echo ========================================================
echo   TUTTI I TEST COMPLETATI CON SUCCESSO!
echo   Avvio Producer Electro senza installazione...
echo ========================================================

if /i "%~1" == "--no-launch" exit /b 0

if exist "release\win-unpacked\Producer Electro.exe" (
    start "" "release\win-unpacked\Producer Electro.exe"
) else (
    start "" cmd /c "npx electron ."
)
exit /b 0

:fail
echo.
echo ========================================================
echo   TEST FALLITI - CONTROLLA L'OUTPUT QUI SOPRA
echo ========================================================
if /i "%~1" NEQ "--no-launch" pause
exit /b 1
