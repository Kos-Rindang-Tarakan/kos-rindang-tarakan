# Kos Rindang Tarakan — Backend

Backend API for **Kos Rindang Tarakan**, a boarding-house property-management system with AI assistance: room-type catalog with physical unit inventory, guest soft-hold booking with monthly/daily add-on pricing, an admin PMS (bookings, catalog, reviews, tickets, analytics), post-stay reviews enriched by AI sentiment analysis, a public web-widget AI chat, and a WhatsApp admin assistant (WAHA) that answers stock/operational questions from realtime database snapshots.

## Features

- **Catalog**: room types (Ekonomi, Deluxe, Exclusive) with physical units (`E01…`, `D01…`, `X01…`), facilities, and S3-hosted photos via presigned uploads
- **Booking**: guest soft-hold (24h) on a _specific unit_, add-on pricing by month or by day, booking-code tracking, WhatsApp confirm link
- **Admin PMS**: booking approve/reject/complete, room/add-on CRUD, unit management, review moderation list with sentiment summary, ticket list/resolve, occupancy KPI + AI forecast
- **AI integration** (separate FastAPI service): web-widget chat with persisted sessions/messages and ticket escalation, sentiment analysis for reviews (+ backfill), room recommendations, occupancy forecasting
- **WhatsApp admin bot**: WAHA (NOWEB) webhook → realtime KPI snapshot → AI answer → reply in WhatsApp; pairing managed from the admin panel

## Tech stack

| Layer       | Choice                                                                |
| ----------- | --------------------------------------------------------------------- |
| Runtime     | Bun 1.4.4 + TypeScript + Express 5                                    |
| Database    | PostgreSQL via Drizzle ORM                                            |
| Auth        | better-auth (email/password, cookie sessions, admin role)             |
| Storage     | S3-compatible (RustFS locally, R2/object storage in production)       |
| AI services | FastAPI companion service (chat, sentiment, recommendation, forecast) |
| WhatsApp    | WAHA (NOWEB engine)                                                   |
| Delivery    | Docker images on GHCR, GitHub Actions CI                              |

## Quickstart (local development)

Prerequisites: Bun ≥ 1.4.4, Docker + Docker Compose.

```bash
bun install
cp .env.example .env                 # fill all required values (see Environment)
cp ai-service.env.example ai-service.env   # optional: only needed for --profile ai

docker compose up -d db s3-storage   # Postgres + RustFS
bun run db:migrate
bun run db:seed                      # admin user (from ADMIN_* env), catalog, physical units, occupied seed bookings
bun run dev                          # http://127.0.0.1:3001/api/v1/health
```

Optional AI/WhatsApp services (separate images, pull from GHCR):

```bash
docker compose --profile ai up -d    # AI service on 127.0.0.1:8000 (models load ~30s)
docker compose --profile waha up -d  # WAHA on 127.0.0.1:3000 — see docs/whatsapp-setup.md for pairing
```

Seeded data mirrors the real property: 46 units with **6 vacant** (E04–E05, D25–D26, X14–X15); the 40 occupied units carry clearly-labeled synthetic `Penghuni Seed …` bookings so public stock, admin views, and KPI checks are realistic out of the box.

### Ports

| Service             | Address                             |
| ------------------- | ----------------------------------- |
| Backend API         | `127.0.0.1:3001` (prefix `/api/v1`) |
| Postgres            | `127.0.0.1:5432`                    |
| RustFS S3 / console | `127.0.0.1:9000` / `127.0.0.1:9001` |
| AI service          | `127.0.0.1:8000`                    |
| WAHA                | `127.0.0.1:3000`                    |

## Environment

All configuration is validated at boot by the Zod schema in `src/config.ts` — the server refuses to start with missing/invalid values. Copy `.env.example` as the template; see **Configuration archetypes**:

- **Backend-consumed** (in `src/config.ts`): database, auth secrets, admin credentials, S3, `AI_SERVICE_URL`, `WAHA_BASE_URL`, `WAHA_API_KEY`, `WHATSAPP_WEBHOOK_URL`
- **WAHA-container only** (compose): dashboard toggles/credentials, `WAHA_LOG_*`, engine/version settings — documented in `docs/whatsapp-setup.md`

## Production deployment

See **[docs/deployment.md](docs/deployment.md)** — production compose stack (`docker-compose.prod.yaml`), first-deploy sequence (migrate + seed one-offs), update/rollback via image tags, backups, and health verification. Backend and AI images publish to `ghcr.io/kos-rindang-tarakan/*` from GitHub Actions on `main` pushes and `v*.*.*` tags.

## WhatsApp admin bot

See **[docs/whatsapp-setup.md](docs/whatsapp-setup.md)** — WAHA provisioning/pairing (dashboard locally, admin-panel endpoints in production), environment matrix, and troubleshooting.

## API contract

The backend contract is maintained in the Bruno collection (source of truth); `openapi.yaml` at the repo root is its local export and is **gitignored** — regenerate/export your copy from Bruno before relying on it. The AI companion service contract lives alongside this repo (`../kos-rindang-ai-service.yaml`, likewise not tracked here). All backend routes are under `/api/v1`, auth under `/api/v1/auth` (native better-auth endpoints only).

## Architecture

Strict one-way layering — routes → controllers → services → repositories:

```
src/
  routes/         HTTP wiring only (method, path, middleware, handler)
  controllers/    req/res translation + envelope; no business rules, no DB
  services/       business logic; calls repositories; owns transactions
  repositories/   all Drizzle/SQL access; no rules, no AppError
  schemas/        Zod request schemas + inferred input types
  db/             Drizzle client, schema, relations, seed
  lib/            config, logger, errors, http, auth, storage, AI/WAHA clients
  middleware/     validate, requireAdmin, webhook HMAC, error handling
```

Conventions that shape the code (full detail in [`AGENTS.md`](AGENTS.md)):

- Success envelope `{success, message, data}`; errors are `AppError` codes from the registry in `src/lib/errors.ts`
- Stock is _derived_ from physical units (approved + unexpired soft-holds), never stored counters
- Calendar dates are WITA (`Asia/Makassar`) via `src/lib/date.ts` — never host/UTC-derived
- Booking creation locks the chosen unit row; review submission locks the booking row

## Testing

```bash
bun run test
```

Runs three isolated suites (mocked modules cannot leak across processes):

1. **Pure unit** (`src/lib`, pricing/images helpers) — no DB/network
2. **Mocked services** (chat, WhatsApp pairing) — repositories/AI/WAHA clients stubbed
3. **Repository integration** (`src/repositories`) — against a disposable `*_test` database the harness creates and migrates automatically; requires a reachable Postgres (`docker compose up -d db`). The harness force-suffixes the DB name with `_test` and aborts otherwise, so your dev data is never touched.

GitHub Actions (`ci.yaml`) runs the same suites plus format/lint/typecheck; `docker.yaml` builds the image, smoke-tests migrations + boot/health against a Postgres service, then publishes to GHCR.

## Project structure

```
src/            application code (layers above)
drizzle/        generated migrations (always committed)
docs/           deployment + WhatsApp runbooks, S3 bucket configs
.github/workflows/  CI verify + GHCR publish pipelines
scripts/        repo bootstrap tooling (git-hook installer)
```

Git hooks in `.githooks/` (installed by `bun install`) enforce formatting, lint, typecheck, and Conventional Commits on commit/push.
