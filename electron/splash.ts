import { BrowserWindow } from 'electron';

let splashWindow: BrowserWindow | null = null;

function buildSplashHtml(): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';" />
<title>Producer Electro — Loading</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    background: transparent;
    overflow: hidden;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Inter, sans-serif;
    user-select: none;
  }
  .shell {
    width: 100%;
    height: 100%;
    padding: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .card {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 20px;
    background: radial-gradient(circle at 20% 15%, rgba(6, 182, 212, 0.16), transparent 48%),
                radial-gradient(circle at 85% 85%, rgba(16, 185, 129, 0.12), transparent 45%),
                linear-gradient(155deg, #0c1018 0%, #07090d 100%);
    border: 1px solid rgba(34, 211, 238, 0.28);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    padding: 28px 32px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }
  .grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(34, 211, 238, 0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(34, 211, 238, 0.035) 1px, transparent 1px);
    background-size: 28px 28px;
    pointer-events: none;
    mask-image: radial-gradient(circle at center, black 35%, transparent 90%);
  }
  .top {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    z-index: 1;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .logo-box {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: linear-gradient(135deg, rgba(6, 182, 212, 0.22), rgba(16, 185, 129, 0.18));
    border: 1px solid rgba(34, 211, 238, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 24px rgba(6, 182, 212, 0.25);
  }
  .title {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: #f8fafc;
    line-height: 1.15;
  }
  .title span {
    background: linear-gradient(90deg, #22d3ee, #34d399);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .subtitle {
    margin-top: 3px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #64748b;
  }
  .badge {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    color: #22d3ee;
    background: rgba(6, 182, 212, 0.1);
    border: 1px solid rgba(34, 211, 238, 0.28);
    padding: 5px 10px;
    border-radius: 999px;
    letter-spacing: 0.08em;
  }
  .center {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    margin: 12px 0;
  }
  .eq {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 5px;
    height: 46px;
  }
  .bar {
    width: 5px;
    border-radius: 999px;
    background: linear-gradient(180deg, #22d3ee 0%, #10b981 100%);
    box-shadow: 0 0 10px rgba(34, 211, 238, 0.35);
    animation: pulse 1.05s ease-in-out infinite alternate;
  }
  .bar:nth-child(1) { height: 14px; animation-delay: 0.00s; }
  .bar:nth-child(2) { height: 28px; animation-delay: 0.12s; }
  .bar:nth-child(3) { height: 42px; animation-delay: 0.24s; }
  .bar:nth-child(4) { height: 22px; animation-delay: 0.36s; }
  .bar:nth-child(5) { height: 38px; animation-delay: 0.48s; }
  .bar:nth-child(6) { height: 46px; animation-delay: 0.18s; }
  .bar:nth-child(7) { height: 30px; animation-delay: 0.30s; }
  .bar:nth-child(8) { height: 40px; animation-delay: 0.42s; }
  .bar:nth-child(9) { height: 20px; animation-delay: 0.10s; }
  .bar:nth-child(10) { height: 32px; animation-delay: 0.28s; }
  .bar:nth-child(11) { height: 16px; animation-delay: 0.44s; }
  @keyframes pulse {
    0% { transform: scaleY(0.35); opacity: 0.55; }
    100% { transform: scaleY(1); opacity: 1; }
  }
  .tagline {
    font-size: 12px;
    color: #94a3b8;
    letter-spacing: 0.03em;
  }
  .bottom {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .status-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
  }
  #status-text {
    color: #cbd5e1;
    font-weight: 500;
  }
  #status-pct {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: #22d3ee;
    font-weight: 700;
  }
  .track {
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.14);
    overflow: hidden;
  }
  .fill {
    width: 12%;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #06b6d4, #22d3ee, #10b981);
    box-shadow: 0 0 12px rgba(34, 211, 238, 0.55);
    transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .footer-meta {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: #475569;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
</style>
</head>
<body>
  <div class="shell">
    <div class="card">
      <div class="grid-bg"></div>
      <div class="top">
        <div class="brand">
          <div class="logo-box">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          </div>
          <div>
            <div class="title">PRODUCER <span>ELECTRO</span></div>
            <div class="subtitle">AI Sound Architect &amp; Studio</div>
          </div>
        </div>
        <div class="badge">PRO EDITION</div>
      </div>

      <div class="center">
        <div class="eq" aria-hidden="true">
          <div class="bar"></div><div class="bar"></div><div class="bar"></div>
          <div class="bar"></div><div class="bar"></div><div class="bar"></div>
          <div class="bar"></div><div class="bar"></div><div class="bar"></div>
          <div class="bar"></div><div class="bar"></div>
        </div>
        <div class="tagline">Suno Bridge · Ableton Live · Producer-AI Pro</div>
      </div>

      <div class="bottom">
        <div class="status-row">
          <span id="status-text">Inizializzazione Studio Rack...</span>
          <span id="status-pct">12%</span>
        </div>
        <div class="track">
          <div class="fill" id="progress-fill"></div>
        </div>
        <div class="footer-meta">
          <span>AUDIO ENGINE v1.0</span>
          <span>LOCAL AI + CLOUD READY</span>
        </div>
      </div>
    </div>
  </div>
  <script>
    window.__setSplashProgress = function(pct, text) {
      var fill = document.getElementById('progress-fill');
      var pctEl = document.getElementById('status-pct');
      var textEl = document.getElementById('status-text');
      if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
      if (pctEl) pctEl.textContent = Math.round(pct) + '%';
      if (textEl && text) textEl.textContent = text;
    };
  </script>
</body>
</html>`;
}

export function createSplashWindow(): BrowserWindow {
  if (splashWindow && !splashWindow.isDestroyed()) {
    return splashWindow;
  }

  splashWindow = new BrowserWindow({
    width: 540,
    height: 330,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    center: true,
    alwaysOnTop: true,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  splashWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.show();
    }
  });

  splashWindow.on('closed', () => {
    splashWindow = null;
  });

  const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(buildSplashHtml())}`;
  void splashWindow.loadURL(dataUrl).catch(() => {});
  return splashWindow;
}

export function updateSplashProgress(percent: number, message: string): void {
  if (!splashWindow || splashWindow.isDestroyed()) return;
  const safePct = Math.max(0, Math.min(100, Math.round(percent)));
  const safeMsg = JSON.stringify(message);
  void splashWindow.webContents
    .executeJavaScript(`window.__setSplashProgress && window.__setSplashProgress(${safePct}, ${safeMsg});`)
    .catch(() => {});
}

export function closeSplashWindow(): void {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
  }
  splashWindow = null;
}
