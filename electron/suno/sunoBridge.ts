import { BrowserWindow } from 'electron';
import type { SunoAdvancedSettings } from '../../src/types/producer';

export interface SunoBridgePayload {
  trackTitle: string;
  stylePrompt: string;
  arrangementAndLyrics: string;
  excludePrompt: string;
  isInstrumental: boolean;
  sunoSettings: SunoAdvancedSettings;
}

let sunoWindow: BrowserWindow | null = null;
let pendingPayload: SunoBridgePayload | null = null;

function buildAutofillScript(payload: SunoBridgePayload): string {
  const serialized = JSON.stringify(payload);
  return `(function() {
  const data = ${serialized};

  function setNativeValue(el, value) {
    if (!el) return false;
    if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
      el.focus();
      try {
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, value);
      } catch {
        el.textContent = value;
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: value }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    const proto = el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) {
      desc.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function clickButtonByText(patterns) {
    const btns = Array.from(document.querySelectorAll('button, [role="tab"], [role="button"]'));
    for (const btn of btns) {
      const txt = (btn.innerText || btn.textContent || '').trim().toLowerCase();
      if (!txt) continue;
      if (patterns.some((p) => txt === p || txt.includes(p))) {
        btn.click();
        return true;
      }
    }
    return false;
  }

  function findField(selectors, placeholderHints) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    const all = Array.from(document.querySelectorAll('textarea, input[type="text"], input:not([type])'));
    for (const el of all) {
      const ph = (el.getAttribute('placeholder') || '').toLowerCase();
      const aria = (el.getAttribute('aria-label') || '').toLowerCase();
      const name = (el.getAttribute('name') || '').toLowerCase();
      const hay = ph + ' ' + aria + ' ' + name;
      if (placeholderHints.some((h) => hay.includes(h))) {
        return el;
      }
    }
    return null;
  }

  function setRangeByLabel(labelHint, targetValue) {
    const inputs = Array.from(document.querySelectorAll('input[type="range"]'));
    for (const input of inputs) {
      const container = input.closest('div, section, label') || input.parentElement;
      const text = (container ? container.innerText : '').toLowerCase();
      if (text.includes(labelHint)) {
        setNativeValue(input, String(targetValue));
        return true;
      }
    }
    return false;
  }

  function findLyricsTextarea(styleEl) {
    const direct = findField(
      [
        'textarea[data-testid*="lyric"]',
        'textarea[aria-label*="lyric" i]',
        '[contenteditable="true"][aria-label*="lyric" i]',
        '[role="textbox"][aria-label*="lyric" i]',
      ],
      ['lyric', 'write some', 'write your', 'add lyrics', 'enter lyrics', 'song structure', 'verse']
    );
    if (direct && direct !== styleEl) return direct;

    // Look for a section/label whose text starts with or equals "Lyrics"
    const labels = Array.from(document.querySelectorAll('label, span, div, h2, h3, p, button'));
    for (const lbl of labels) {
      const t = (lbl.textContent || '').trim().toLowerCase();
      if (t === 'lyrics' || t === 'custom lyrics') {
        let cur = lbl.parentElement;
        for (let depth = 0; depth < 5 && cur; depth++) {
          const ta = cur.querySelector('textarea, [contenteditable="true"], [role="textbox"]');
          if (ta && ta !== styleEl) return ta;
          cur = cur.parentElement;
        }
      }
    }

    // Fallback: largest visible textarea or textbox that is not Style or Exclude
    const tas = Array.from(document.querySelectorAll('textarea, [contenteditable="true"], [role="textbox"]')).filter((ta) => {
      if (ta === styleEl) return false;
      const ph = (ta.getAttribute('placeholder') || ta.getAttribute('aria-label') || '').toLowerCase();
      return !ph.includes('style') && !ph.includes('exclude') && !ph.includes('title') && ta.offsetParent !== null;
    });
    return tas[0] || null;
  }

  function ensureLyricsVisible() {
    // If Instrumental switch is ON, Suno hides Lyrics; turn it OFF if we have arrangement/lyrics
    const switches = Array.from(document.querySelectorAll('[role="switch"], input[type="checkbox"]'));
    for (const sw of switches) {
      const container = sw.closest('div, label, section') || sw.parentElement;
      const txt = (container ? container.innerText : '').toLowerCase();
      if (txt.includes('instrumental')) {
        const checked = sw.getAttribute('aria-checked') === 'true' || sw.checked === true;
        if (checked) sw.click();
      }
    }
    // Click collapsed Lyrics accordion header if no textarea is visible yet
    const hasLyricTa = Boolean(findLyricsTextarea(null));
    if (!hasLyricTa) {
      clickButtonByText(['lyrics']);
    }
  }

  function applyFields() {
    let filled = 0;

    // Style of Music
    const styleEl = findField(
      ['textarea[data-testid*="style"]', 'input[data-testid*="style"]', 'textarea[aria-label*="style" i]'],
      ['style of music', 'enter style', 'genre', 'styles']
    );
    if (styleEl && data.stylePrompt) {
      if (setNativeValue(styleEl, data.stylePrompt)) filled++;
    }

    // Lyrics / Arrangement
    const lyricsEl = findLyricsTextarea(styleEl);
    if (lyricsEl && data.arrangementAndLyrics) {
      if (setNativeValue(lyricsEl, data.arrangementAndLyrics)) filled++;
    }

    // Exclude Styles
    if (data.excludePrompt) {
      const excludeEl = findField(
        ['input[aria-label*="exclude" i]', 'textarea[aria-label*="exclude" i]'],
        ['exclude', 'negative']
      );
      if (excludeEl && setNativeValue(excludeEl, data.excludePrompt)) filled++;
    }

    // Title
    const titleEl = findField(
      ['input[aria-label*="title" i]', 'input[data-testid*="title"]'],
      ['enter a title', 'song title', 'track title', 'title']
    );
    if (titleEl && data.trackTitle) {
      if (setNativeValue(titleEl, data.trackTitle)) filled++;
    }

    // Vocal Gender
    if (data.sunoSettings && data.sunoSettings.vocalGender && data.sunoSettings.vocalGender !== 'auto') {
      clickButtonByText([data.sunoSettings.vocalGender]);
    }

    // Sliders (Weirdness, Style Influence, Variety)
    if (data.sunoSettings) {
      if (setRangeByLabel('weirdness', data.sunoSettings.weirdness)) filled++;
      if (setRangeByLabel('style influence', data.sunoSettings.styleInfluence)) filled++;
      if (setRangeByLabel('variety', data.sunoSettings.variety)) filled++;
    }

    return filled;
  }

  function renderHud(filledCount) {
    const existing = document.getElementById('pe-suno-bridge-hud');
    if (existing) existing.remove();

    const hud = document.createElement('div');
    hud.id = 'pe-suno-bridge-hud';
    hud.style.cssText = [
      'position:fixed',
      'bottom:16px',
      'right:16px',
      'z-index:999999',
      'background:rgba(12,15,22,0.95)',
      'border:1px solid rgba(34,211,238,0.45)',
      'border-radius:12px',
      'padding:10px 14px',
      'color:#e2e8f0',
      'font-family:ui-monospace,SFMono-Regular,Menlo,monospace',
      'font-size:12px',
      'box-shadow:0 12px 32px rgba(0,0,0,0.55)',
      'display:flex',
      'align-items:center',
      'gap:10px',
    ].join(';');

    const status = document.createElement('span');
    status.textContent = filledCount > 0
      ? 'Producer Electro: ' + filledCount + ' campi compilati'
      : 'Producer Electro: Accedi e apri Custom, poi clicca Compila';

    const fillBtn = document.createElement('button');
    fillBtn.textContent = 'Compila Campi';
    fillBtn.style.cssText = 'background:#06b6d4;color:#08090c;border:none;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer;';
    fillBtn.onclick = function() {
      ensureLyricsVisible();
      setTimeout(function() {
        const count = applyFields();
        status.textContent = count > 0
          ? 'Producer Electro: ' + count + ' campi compilati!'
          : 'Apri la tab Custom su Suno e riprova';
      }, 200);
    };

    const copyLyricsBtn = document.createElement('button');
    copyLyricsBtn.textContent = 'Copia Lyrics';
    copyLyricsBtn.style.cssText = 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:6px 10px;font-weight:600;cursor:pointer;';
    copyLyricsBtn.onclick = function() {
      if (navigator.clipboard && data.arrangementAndLyrics) {
        navigator.clipboard.writeText(data.arrangementAndLyrics).then(function() {
          copyLyricsBtn.textContent = 'Lyrics Copiate!';
          setTimeout(function() { copyLyricsBtn.textContent = 'Copia Lyrics'; }, 1600);
        });
      }
    };

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = 'background:transparent;color:#94a3b8;border:1px solid #334155;border-radius:6px;padding:4px 8px;cursor:pointer;';
    closeBtn.onclick = function() { hud.remove(); };

    hud.appendChild(status);
    hud.appendChild(fillBtn);
    hud.appendChild(copyLyricsBtn);
    hud.appendChild(closeBtn);
    document.body.appendChild(hud);
  }

  setTimeout(function() {
    clickButtonByText(['custom']);
    setTimeout(function() {
      ensureLyricsVisible();
      setTimeout(function() {
        const count = applyFields();
        renderHud(count);
      }, 250);
    }, 350);
  }, 600);
})();`;
}

export async function openSunoBridge(
  payload: SunoBridgePayload,
  parentWindow?: BrowserWindow | null
): Promise<{ opened: boolean; url: string }> {
  pendingPayload = payload;
  const targetUrl = 'https://suno.com/create';

  if (sunoWindow && !sunoWindow.isDestroyed()) {
    sunoWindow.show();
    sunoWindow.focus();
    const currentUrl = sunoWindow.webContents.getURL();
    if (!currentUrl.includes('suno.com')) {
      await sunoWindow.loadURL(targetUrl);
    } else {
      await sunoWindow.webContents.executeJavaScript(buildAutofillScript(payload)).catch(() => {});
    }
    return { opened: true, url: sunoWindow.webContents.getURL() || targetUrl };
  }

  sunoWindow = new BrowserWindow({
    width: 1220,
    height: 840,
    minWidth: 960,
    minHeight: 680,
    title: 'Producer Electro — Suno Studio Bridge',
    backgroundColor: '#08090C',
    parent: parentWindow ?? undefined,
    webPreferences: {
      partition: 'persist:suno-bridge',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  sunoWindow.on('closed', () => {
    sunoWindow = null;
  });

  sunoWindow.webContents.on('did-finish-load', () => {
    if (!sunoWindow || sunoWindow.isDestroyed() || !pendingPayload) return;
    const url = sunoWindow.webContents.getURL();
    if (url.includes('suno.com/create')) {
      sunoWindow.webContents
        .executeJavaScript(buildAutofillScript(pendingPayload))
        .catch(() => {});
    }
  });

  await sunoWindow.loadURL(targetUrl);
  return { opened: true, url: targetUrl };
}
