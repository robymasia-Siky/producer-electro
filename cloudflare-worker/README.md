# Cloudflare Workers + D1 Setup (100% Free Tier)

1. Installa Wrangler e fai login (gratuito su Cloudflare):
   ```bash
   npm install -g wrangler
   wrangler login
   ```

2. Crea il database SQLite D1 gratuito (5 GB gratis):
   ```bash
   cd cloudflare-worker
   wrangler d1 create producer-electro-db
   ```
   Copia il `database_id` stampato e incollalo in `cloudflare-worker/wrangler.toml`.

3. Crea la tabella su D1:
   ```bash
   wrangler d1 execute producer-electro-db --remote --file=schema.sql
   ```

4. Imposta il tuo token privato per scaricare il dataset QLoRA (`/export-jsonl`):
   ```bash
   wrangler secret put ADMIN_EXPORT_TOKEN
   ```

5. Pubblica il Worker:
   ```bash
   wrangler deploy
   ```
   Otterrai un URL tipo `https://producer-electro-community.<tuo-account>.workers.dev`.
   Inseriscilo nelle impostazioni **Community Cloud** dentro Producer Electro!

### Scaricare il dataset QLoRA dalla tua RTX 4060
```bash
curl -H "Authorization: Bearer IL_TUO_TOKEN" https://producer-electro-community.<tuo-account>.workers.dev/export-jsonl -o community-dataset.jsonl
```
