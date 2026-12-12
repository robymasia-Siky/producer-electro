import type {
  GeneratedPromptResult,
  LearnedExample,
  MainGenre,
  ProducerConfig,
  TargetPlatform,
  VocalMode,
} from '../types/producer.ts';

const OPT_IN_KEY = 'producer-electro-community-optin-v1';
const ENDPOINT_KEY = 'producer-electro-community-url-v1';

// Public Community Worker URL (Cloudflare Workers + D1)
const DEFAULT_COMMUNITY_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_COMMUNITY_API_URL) ||
  'https://producer-electro-community.robymasia-studio.workers.dev';

export function loadCommunityOptIn(): boolean {
  try {
    return localStorage.getItem(OPT_IN_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function saveCommunityOptIn(enabled: boolean): void {
  try {
    localStorage.setItem(OPT_IN_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }
}

export function loadCommunityEndpoint(): string {
  try {
    return localStorage.getItem(ENDPOINT_KEY) || DEFAULT_COMMUNITY_URL;
  } catch {
    return DEFAULT_COMMUNITY_URL;
  }
}

export function saveCommunityEndpoint(url: string): void {
  try {
    localStorage.setItem(ENDPOINT_KEY, url.trim().replace(/\/$/, ''));
  } catch {
    // Ignore
  }
}

export async function submitGoldToCommunity(
  endpoint: string,
  config: ProducerConfig,
  result: GeneratedPromptResult,
  qualityScore: number
): Promise<{ ok: boolean; error?: string }> {
  const cleanUrl = endpoint.trim().replace(/\/$/, '');
  if (!cleanUrl) return { ok: false, error: 'Endpoint non configurato' };

  try {
    const res = await fetch(`${cleanUrl}/api/gold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetPlatform: config.targetPlatform,
        mainGenre: config.mainGenre,
        subGenre: config.subGenre,
        bpm: config.bpm,
        vocalMode: config.vocalMode,
        stylePrompt: result.stylePrompt,
        arrangementAndLyrics: result.arrangementAndLyrics,
        excludePrompt: result.excludePrompt,
        qualityScore,
      }),
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Errore rete',
    };
  }
}

export async function fetchCommunityGold(
  endpoint: string,
  subGenre?: string
): Promise<{ ok: boolean; items: LearnedExample[]; error?: string }> {
  const cleanUrl = endpoint.trim().replace(/\/$/, '');
  if (!cleanUrl) return { ok: false, items: [], error: 'Endpoint non configurato' };

  try {
    const qs = subGenre ? `?subGenre=${encodeURIComponent(subGenre)}&limit=20` : '?limit=20';
    const res = await fetch(`${cleanUrl}/api/gold${qs}`);
    if (!res.ok) return { ok: false, items: [], error: `HTTP ${res.status}` };
    const data = (await res.json()) as {
      ok?: boolean;
      items?: Array<Record<string, unknown>>;
    };
    const items: LearnedExample[] = (data.items ?? []).map((row, idx) => ({
      id: `community-${Date.now()}-${idx}`,
      source: 'curated',
      targetPlatform: (row.target_platform === 'udio' ? 'udio' : 'suno') as TargetPlatform,
      mainGenre: String(row.main_genre ?? 'Techno') as MainGenre,
      subGenre: String(row.sub_genre ?? 'Melodic Techno'),
      bpm: Number(row.bpm ?? 128),
      vocalMode: String(row.vocal_mode ?? 'instrumental') as VocalMode,
      stylePrompt: String(row.style_prompt ?? ''),
      arrangementAndLyrics: String(row.arrangement_and_lyrics ?? ''),
      excludePrompt: String(row.exclude_prompt ?? ''),
      producerNotes: ['Community Gold Prompt'],
      createdAt: String(row.created_at ?? new Date().toISOString()),
    }));
    return { ok: true, items: items.filter((i) => i.stylePrompt.length > 0) };
  } catch (err) {
    return {
      ok: false,
      items: [],
      error: err instanceof Error ? err.message : 'Errore rete',
    };
  }
}
