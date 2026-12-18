# Production Deployment

Production runs a single-host Docker Compose stack (`docker-compose.prod.yaml`): backend, AI service, WAHA, and Postgres on one internal network. Object storage is **external** (R2/AWS S3) — no storage service runs in production. The backend port binds to loopback only; a host reverse proxy (Nginx/Caddy) terminates TLS and fronts it.

## Topology

```
Internet ──HTTPS──▶ Host reverse proxy ──▶ 127.0.0.1:3001 backend (ghcr.io/kos-rindang-tarakan/kos-rindang-backend)
                                              │
                        compose network ──────┼── ai-service:8000 (ghcr.io/kos-rindang-tarakan/ai-service)
                                              ├── waha:3000 (devlikeapro/waha:noweb)
                                              └── db:5432 (postgres, unpublished)
External S3/R2 ◀── backend presigned uploads / WAHA media stays local (text-only bot)
```

Only the backend port is published, and only on loopback. DB, AI service, and WAHA have **no published ports** in production — every hop is compose-network internal, including the WAHA webhook (`http://backend:3001/api/v1/webhook/whatsapp`).

## Prerequisites

- Docker + Compose v2 on the server
- ~4 GB free disk for image pulls (AI service ≈1.4 GB, WAHA ≈0.5 GB) and ~2 GB RAM headroom (AI models + WAHA NOWEB)
- GHCR pull access: if the packages are private, `docker login ghcr.io` with a `read:packages` token first
- A reverse proxy with a TLS certificate for your API domain

## First deploy

```bash
# 1. Prepare env files on the server (never commit these):
cp .env.production.example .env        # fill every required value
cp ai-service.env.example ai-service.env   # fill Agnes/Instabox keys, unquoted values

# 2. Pull images
docker compose -f docker-compose.prod.yaml pull

# 3. Migrate (one-off, same backend image)
docker compose -f docker-compose.prod.yaml --profile migrate run --rm backend-migrate

# 4. Seed first admin + catalog (one-off; idempotent)
docker compose -f docker-compose.prod.yaml --profile migrate run --rm backend-migrate bun dist/seed.js

# 5. Start the stack
docker compose -f docker-compose.prod.yaml up -d

# 6. Verify
curl http://127.0.0.1:3001/api/v1/health
docker compose -f docker-compose.prod.yaml exec backend \
  bun -e "const r = await fetch('http://ai-service:8000/api/v1/ai/health'); console.log(r.status)"
docker compose -f docker-compose.prod.yaml logs -f backend
```

Then pair WhatsApp from the admin panel (see [whatsapp-setup.md](whatsapp-setup.md)) and point the reverse proxy at `127.0.0.1:3001`.

## Environment notes

- Internal hostnames are forced by the compose file (`DB_HOST=db`, `AI_SERVICE_URL=http://ai-service:8000`, `WAHA_BASE_URL=http://waha:3000`, `WHATSAPP_WEBHOOK_URL=http://backend:3001/api/v1/webhook/whatsapp`) — the `.env` values for these only matter for non-compose runs.
- `BETTER_AUTH_URL` must be the public proxy origin; `CORS_ORIGINS` the frontend origin(s). Cookie-carrying auth POSTs require a valid `Origin` header matching `trustedOrigins`.
- WAHA sessions live in the same Postgres cluster (WAHA creates its own namespace databases; the entry database in its URL is the `postgres` maintenance DB) — so DB backups below also cover WhatsApp pairing state.
- `WAHA_DASHBOARD_ENABLED` defaults to off via compose interpolation; leave it unset in production.
- If you pinned `BACKEND_IMAGE_TAG`/`AI_IMAGE_TAG` (recommended after first deploy), updates and rollbacks are env changes, not file edits.

## Update procedure

```bash
# In .env: set BACKEND_IMAGE_TAG=sha-<new-short> (and AI_IMAGE_TAG likewise if updated)
docker compose -f docker-compose.prod.yaml pull backend ai-service
# Migrate BEFORE recreating the backend:
docker compose -f docker-compose.prod.yaml --profile migrate run --rm backend-migrate
docker compose -f docker-compose.prod.yaml up -d backend ai-service
curl http://127.0.0.1:3001/api/v1/health
```

Images are published by GitHub Actions on every `main` push (`sha-<short>` + `latest`) and on `v*.*.*` tags (semver). Pinning to `sha-` tags is the reproducible path.

## Rollback

Set the previous `sha-` tag in `.env` and `up -d` the affected service. Caveat: migrations are forward-only — rolling back code across a migration boundary requires the previous code to tolerate the new schema (additive migrations are safe; dropped columns are not). Pin _before_ deploying a migration you care about.

## Backups

- **Database**: `db_data` volume — schedule `pg_dump` from the db container (this also captures WAHA session state, which lives in Postgres).
- **Object storage**: external provider's own versioning/lifecycle; room photos are uploads, not generated data.
- **Env files**: store server `.env` + `ai-service.env` in your password manager — they hold every secret (auth, DB, S3, AI, WAHA keys).

## Troubleshooting

| Symptom                   | Check                                                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Backend exits immediately | `docker compose logs backend` — config validation lists every missing/invalid env var by name                                |
| `/health` 503             | DB unreachable: `exec backend` ping or `logs db`; migration profile run first?                                               |
| Chat/recommendations 502  | AI service logs (`logs ai-service`); first ~30s after start is model loading (its `503` becomes our `502`)                   |
| WhatsApp bot silent       | `GET /admin/whatsapp/session` (panel or curl with admin cookie) — see [whatsapp-setup.md](whatsapp-setup.md)                 |
| Images 403 on upload      | Presigned PUT is direct-to-bucket: check the bucket CORS allows your frontend origin `PUT` + `Content-Type` (see `docs/s3/`) |
