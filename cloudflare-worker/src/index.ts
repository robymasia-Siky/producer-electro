export interface Env {
  DB: D1Database;
  ADMIN_EXPORT_TOKEN?: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // 1. Health check
    if (request.method === 'GET' && url.pathname === '/') {
      return json({ ok: true, service: 'producer-electro-community-d1' });
    }

    // 2. Submit promoted Gold Prompt (anonymous)
    if (request.method === 'POST' && url.pathname === '/api/gold') {
      try {
        const body = (await request.json()) as Record<string, unknown>;
        const targetPlatform = body.targetPlatform === 'udio' ? 'udio' : 'suno';
        const mainGenre = String(body.mainGenre ?? '').trim().slice(0, 40);
        const subGenre = String(body.subGenre ?? '').trim().slice(0, 80);
        const bpm = Math.round(Number(body.bpm ?? 128));
        const vocalMode = String(body.vocalMode ?? 'instrumental').trim().slice(0, 30);
        const stylePrompt = String(body.stylePrompt ?? '').trim();
        const arrangementAndLyrics = String(body.arrangementAndLyrics ?? '').trim();
        const excludePrompt = String(body.excludePrompt ?? '').trim().slice(0, 400);
        const qualityScore = Math.max(0, Math.min(100, Math.round(Number(body.qualityScore ?? 80))));

        if (
          !mainGenre ||
          !subGenre ||
          stylePrompt.length < 15 ||
          stylePrompt.length > 1500 ||
          arrangementAndLyrics.length < 10 ||
          arrangementAndLyrics.length > 5000 ||
          Number.isNaN(bpm) ||
          bpm < 40 ||
          bpm > 240
        ) {
          return json({ ok: false, error: 'Invalid prompt payload' }, 400);
        }

        const promptHash = await sha256Hex(
          `${targetPlatform}|${subGenre}|${stylePrompt.toLowerCase()}`
        );

        await env.DB.prepare(
          `INSERT INTO community_gold_prompts
            (prompt_hash, target_platform, main_genre, sub_genre, bpm, vocal_mode, style_prompt, arrangement_and_lyrics, exclude_prompt, quality_score)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(prompt_hash) DO UPDATE SET
            votes = votes + 1,
            quality_score = MAX(quality_score, excluded.quality_score)`
        )
          .bind(
            promptHash,
            targetPlatform,
            mainGenre,
            subGenre,
            bpm,
            vocalMode,
            stylePrompt,
            arrangementAndLyrics,
            excludePrompt,
            qualityScore
          )
          .run();

        return json({ ok: true, hash: promptHash }, 201);
      } catch (err) {
        return json(
          { ok: false, error: err instanceof Error ? err.message : 'Server error' },
          500
        );
      }
    }

    // 3. Fetch top Community Gold Prompts for Few-Shot Sync
    if (request.method === 'GET' && url.pathname === '/api/gold') {
      const subGenre = url.searchParams.get('subGenre');
      const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') ?? 20)));

      const stmt = subGenre
        ? env.DB.prepare(
            `SELECT target_platform, main_genre, sub_genre, bpm, vocal_mode, style_prompt, arrangement_and_lyrics, exclude_prompt, votes, created_at
             FROM community_gold_prompts
             WHERE sub_genre = ?
             ORDER BY votes DESC, created_at DESC
             LIMIT ?`
          ).bind(subGenre, limit)
        : env.DB.prepare(
            `SELECT target_platform, main_genre, sub_genre, bpm, vocal_mode, style_prompt, arrangement_and_lyrics, exclude_prompt, votes, created_at
             FROM community_gold_prompts
             ORDER BY votes DESC, created_at DESC
             LIMIT ?`
          ).bind(limit);

      const { results } = await stmt.all();
      return json({ ok: true, items: results ?? [] });
    }

    // 4. Private QLoRA JSONL Export for RTX 4060 Fine-Tuning
    if (request.method === 'GET' && url.pathname === '/export-jsonl') {
      const auth = request.headers.get('Authorization') ?? '';
      const expected = env.ADMIN_EXPORT_TOKEN ? `Bearer ${env.ADMIN_EXPORT_TOKEN}` : '';
      if (!expected || auth !== expected) {
        return json({ ok: false, error: 'Unauthorized' }, 401);
      }

      const { results } = await env.DB.prepare(
        `SELECT target_platform, main_genre, sub_genre, bpm, vocal_mode, style_prompt, arrangement_and_lyrics, exclude_prompt
         FROM community_gold_prompts
         ORDER BY votes DESC, created_at DESC`
      ).all();

      const lines = (results ?? []).map((row: Record<string, unknown>) =>
        JSON.stringify({
          messages: [
            {
              role: 'system',
              content: `You are Producer AI creating precision ${String(row.target_platform).toUpperCase()} prompts for ${row.sub_genre} (${row.bpm} BPM). Output ONLY valid JSON.`,
            },
            {
              role: 'user',
              content: JSON.stringify({
                targetPlatform: row.target_platform,
                mainGenre: row.main_genre,
                genre: row.sub_genre,
                bpm: row.bpm,
                vocalMode: row.vocal_mode,
              }),
            },
            {
              role: 'assistant',
              content: JSON.stringify({
                stylePrompt: row.style_prompt,
                arrangementAndLyrics: row.arrangement_and_lyrics,
                excludePrompt: row.exclude_prompt,
              }),
            },
          ],
        })
      );

      return new Response(lines.join('\n'), {
        status: 200,
        headers: {
          'Content-Type': 'application/x-ndjson',
          'Content-Disposition': 'attachment; filename="community-qlora-dataset.jsonl"',
          ...CORS_HEADERS,
        },
      });
    }

    return json({ ok: false, error: 'Not found' }, 404);
  },
};
