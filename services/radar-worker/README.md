# Aimake Unified Radar Worker (`radar.aimake.cc`)

Lightweight Cloudflare Worker (zero npm runtime deps, Free-tier friendly ~8 subrequests per 2h Cron) that aggregates key-free tech, agent, and Voice AI sources into static JSON endpoints:

- `GET /v1/all.json` — All ranked & deduplicated items (30-day window)
- `GET /v1/aimake.json` — Aimake Studio / creator & multimodal AI channel
- `GET /v1/workdeck.json` — WorkDeck / dev-tools, MCP & coding agents channel
- `GET /v1/voice-ai.json` — Voice AI Radar (TTS / ASR / RTC / full-duplex / frameworks)
- `GET /v1/health.json` — Per-source health, latency, counts, and last-good timestamp
- `POST /v1/refresh` — Optional manual refresh (`Authorization: Bearer <RADAR_ADMIN_TOKEN>`)

## One-Click Deployment

```bash
cd services/radar-worker

# 1. Create the KV namespace once and paste its ID into wrangler.toml
wrangler kv namespace create RADAR_KV

# 2. (Optional) Set an admin token for immediate initial warm-up
wrangler secret put RADAR_ADMIN_TOKEN

# 3. Deploy Worker + Custom Domain route (radar.aimake.cc)
wrangler deploy

# 4. Trigger initial warm-up immediately (or wait for the next 2h Cron)
RADAR_HOST=radar.aimake.cc
curl -X POST "https://${RADAR_HOST}/v1/refresh" -H "Authorization: Bearer <YOUR_TOKEN>"
```
