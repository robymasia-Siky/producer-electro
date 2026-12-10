CREATE TABLE IF NOT EXISTS community_gold_prompts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prompt_hash TEXT NOT NULL UNIQUE,
  target_platform TEXT NOT NULL CHECK (target_platform IN ('suno', 'udio')),
  main_genre TEXT NOT NULL,
  sub_genre TEXT NOT NULL,
  bpm INTEGER NOT NULL CHECK (bpm >= 40 AND bpm <= 240),
  vocal_mode TEXT NOT NULL,
  style_prompt TEXT NOT NULL,
  arrangement_and_lyrics TEXT NOT NULL,
  exclude_prompt TEXT NOT NULL DEFAULT '',
  quality_score INTEGER NOT NULL DEFAULT 80,
  votes INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gold_genre ON community_gold_prompts (main_genre, sub_genre, target_platform);
CREATE INDEX IF NOT EXISTS idx_gold_votes ON community_gold_prompts (votes DESC, created_at DESC);
