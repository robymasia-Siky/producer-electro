import type { ProducerConfig } from '../types/producer.ts';
import type { CoverArtCloudSettings, CoverArtEngine } from '../types/coverArt.ts';

const ENGINE_KEY = 'pe_cover_art_engine_v1';
const CLOUD_SETTINGS_KEY = 'pe_cover_art_cloud_settings_v1';

const DEFAULT_CLOUD_SETTINGS: CoverArtCloudSettings = {
  cloudflareAccountId: '',
  cloudflareApiToken: '',
  huggingfaceToken: '',
  customEndpointUrl: 'https://api.openai.com',
  customApiKey: '',
  customModel: 'dall-e-3',
};

export function loadCoverArtEngine(): CoverArtEngine {
  try {
    const raw = window.localStorage.getItem(ENGINE_KEY);
    if (
      raw === 'local-sdxl' ||
      raw === 'cloudflare-flux' ||
      raw === 'huggingface-flux' ||
      raw === 'openai-compatible'
    ) {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'local-sdxl';
}

export function saveCoverArtEngine(engine: CoverArtEngine): void {
  try {
    window.localStorage.setItem(ENGINE_KEY, engine);
  } catch {
    // ignore
  }
}

export function loadCoverArtCloudSettings(): CoverArtCloudSettings {
  try {
    const raw = window.localStorage.getItem(CLOUD_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_CLOUD_SETTINGS };
    return { ...DEFAULT_CLOUD_SETTINGS, ...(JSON.parse(raw) as Partial<CoverArtCloudSettings>) };
  } catch {
    return { ...DEFAULT_CLOUD_SETTINGS };
  }
}

export function saveCoverArtCloudSettings(settings: CoverArtCloudSettings): void {
  try {
    window.localStorage.setItem(CLOUD_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function isChatImageRequest(text: string): boolean {
  const lower = text.toLowerCase();
  const hasActionVerb = /\b(crea|genera|disegna|fai|produci|realizza|fammi|create|generate|make)\b/.test(
    lower
  );
  const hasVisualTarget =
    /\b(immagine|immagini|copertina|copertine|cover\s*art|cover|artwork|locandina|poster|foto|visual)\b/.test(
      lower
    );
  return hasActionVerb && hasVisualTarget;
}

export function buildChatCoverPrompt(
  userText: string,
  config: ProducerConfig,
  existingCoverPrompt?: string
): string {
  const cleaned = userText
    .replace(
      /\b(crea|genera|disegna|fai|produci|realizza|fammi|un'?immagine|una\s+copertina|la\s+copertina|cover\s*art|per\s+questa\s+traccia|per\s+il\s+brano|di\s+questa\s+traccia)\b/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 12) {
    return `Electronic music vinyl album cover art, ${cleaned}, ${config.subGenre} aesthetic, ${config.moods.slice(0, 3).join(', ') || 'dark atmospheric studio lighting'}, ultra detailed, high contrast, square 1:1 composition, no text or watermarks`;
  }

  if (existingCoverPrompt?.trim()) {
    return existingCoverPrompt.trim();
  }

  return `Minimalist high-fashion electronic music album cover art, ${config.subGenre}, ${config.moods.slice(0, 3).join(', ') || 'hypnotic neon club atmosphere'}, ${config.concept || 'analog synth hardware reflections'}, square 1:1 composition, no text`;
}
