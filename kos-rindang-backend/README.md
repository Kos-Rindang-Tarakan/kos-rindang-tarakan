# Kos Rindang Tarakan — Backend

API backend untuk **Kos Rindang Tarakan**, sistem property-management hunian kos dengan bantuan AI: katalog tipe kamar dengan inventaris unit fisik, booking soft-hold tamu dengan harga add-on bulanan/harian, PMS admin (booking, katalog, ulasan, tiket, analitik), ulasan pasca-sewa yang diperkaya analisis sentimen AI, chat web-widget AI publik, dan asisten WhatsApp admin (WAHA) yang menjawab pertanyaan stok/operasional dari snapshot database real-time.

## Fitur

- **Katalog**: tipe kamar (Ekonomi, Deluxe, Exclusive) dengan unit fisik (`E01…`, `D01…`, `X01…`), fasilitas, dan foto yang di-host di S3 via presigned upload
- **Booking**: soft-hold tamu (24 jam) pada _unit tertentu_, harga add-on per bulan atau per hari, pelacakan kode booking, tautan konfirmasi WhatsApp
- **PMS Admin**: approve/reject/complete booking, CRUD kamar/add-on, manajemen unit, daftar moderasi ulasan dengan ringkasan sentimen, daftar/selesaikan tiket, KPI okupansi + forecast AI
- **Integrasi AI** (AI service FastAPI terpisah): chat web-widget dengan sesi/pesan terpersistensi dan eskalasi tiket, analisis sentimen ulasan (+ backfill), rekomendasi kamar, forecasting okupansi
- **Bot WhatsApp admin**: webhook WAHA (NOWEB) → snapshot KPI real-time → jawaban AI → balasan di WhatsApp; pairing dikelola dari panel admin

## Stack teknologi

| Layer      | Pilihan                                                               |
| ---------- | --------------------------------------------------------------------- |
| Runtime    | Bun 1.4.4 + TypeScript + Express 5                                    |
| Database   | PostgreSQL via Drizzle ORM                                            |
| Auth       | better-auth (email/password, sesi cookie, role admin)                 |
| Storage    | S3-compatible (RustFS lokal, R2/object storage di production)         |
| Layanan AI | FastAPI companion service (chat, sentiment, recommendation, forecast) |
| WhatsApp   | WAHA (engine NOWEB)                                                   |
| Delivery   | Docker image di GHCR, CI GitHub Actions                               |

## Mulai cepat (pengembangan lokal)

Prasyarat: Bun ≥ 1.4.4, Docker + Docker Compose.

```bash
bun install
cp .env.example .env                 # isi semua nilai wajib (lihat Environment)
cp ai-service.env.example ai-service.env   # opsional: hanya untuk --profile ai

docker compose up -d db s3-storage   # Postgres + RustFS
bun run db:migrate
bun run db:seed                      # user admin (dari env ADMIN_*), katalog, unit fisik, booking seed terisi
bun run dev                          # http://127.0.0.1:3001/api/v1/health
```

Layanan AI/WhatsApp opsional (image terpisah, pull dari GHCR):

```bash
docker compose --profile ai up -d    # AI service di 127.0.0.1:8000 (model termuat ~30 dtk)
docker compose --profile waha up -d  # WAHA di 127.0.0.1:3000 — lihat docs/whatsapp-setup.md untuk pairing
```

Data hasil seed mencerminkan properti nyata: 46 unit dengan **6 kosong** (E04–E05, D25–D26, X14–X15); ke-40 unit terisi membawa booking sintetis berlabel jelas `Penghuni Seed …` sehingga stok publik, tampilan admin, dan pengecekan KPI realistis sejak awal.

### Port

| Service             | Alamat                              |
| ------------------- | ----------------------------------- |
| Backend API         | `127.0.0.1:3001` (prefix `/api/v1`) |
| Postgres            | `127.0.0.1:5432`                    |
| RustFS S3 / console | `127.0.0.1:9000` / `127.0.0.1:9001` |
| AI service          | `127.0.0.1:8000`                    |
| WAHA                | `127.0.0.1:3000`                    |

## Environment

Seluruh konfigurasi divalidasi saat boot oleh skema Zod di `src/config.ts` — server menolak mulai dengan nilai hilang/tidak valid. Salin `.env.example` sebagai templat; lihat **Arketipe konfigurasi**:

- **Dikonsumsi backend** (di `src/config.ts`): database, secret auth, kredensial admin, S3, `AI_SERVICE_URL`, `WAHA_BASE_URL`, `WAHA_API_KEY`, `WHATSAPP_WEBHOOK_URL`
- **Hanya container WAHA** (compose): toggle/kredensial dashboard, `WAHA_LOG_*`, pengaturan engine/versi — didokumentasikan di `docs/whatsapp-setup.md`

## Deployment production

Lihat **[docs/deployment.md](docs/deployment.md)** — stack compose production (`docker-compose.prod.yaml`), urutan first-deploy (one-off migrate + seed), update/rollback via tag image, backup, dan verifikasi kesehatan. Image backend dan AI terbit ke `ghcr.io/kos-rindang-tarakan/*` dari GitHub Actions pada push `main` dan tag `v*.*.*`.

## Bot WhatsApp admin

Lihat **[docs/whatsapp-setup.md](docs/whatsapp-setup.md)** — provisioning/pairing WAHA (dashboard lokal, endpoint panel admin di production), matriks environment, dan troubleshooting.

## Kontrak API

Kontrak backend dikelola di koleksi Bruno (sumber kebenaran); `openapi.yaml` di root repo adalah export lokalnya dan **di-gitignore** — regenerasi/export salinan Anda dari Bruno sebelum mengandalkannya. Kontrak AI companion service ada di samping repo ini (`../kos-rindang-ai-service.yaml`, juga tidak terlacak di sini). Semua route backend berada di `/api/v1`, auth di `/api/v1/auth` (hanya endpoint native better-auth).

## Arsitektur

Layering satu arah yang ketat — routes → controllers → services → repositories:

```
src/
  routes/         wiring HTTP saja (method, path, middleware, handler)
  controllers/    translasi req/res + envelope; tanpa aturan bisnis, tanpa DB
  services/       logika bisnis; memanggil repositories; memiliki transaksi
  repositories/   seluruh akses Drizzle/SQL; tanpa aturan, tanpa AppError
  schemas/        skema request Zod + tipe input hasil inferensi
  db/             klien Drizzle, schema, relations, seed
  lib/            config, logger, errors, http, auth, storage, klien AI/WAHA
  middleware/     validate, requireAdmin, HMAC webhook, error handling
```

Konvensi yang membentuk kode (detail lengkap di [`AGENTS.md`](AGENTS.md)):

- Envelope sukses `{success, message, data}`; error adalah kode `AppError` dari registry di `src/lib/errors.ts`
- Stok _diturunkan_ dari unit fisik (approved + soft-hold belum kedaluwarsa), tidak pernah counter tersimpan
- Tanggal kalender adalah WITA (`Asia/Makassar`) via `src/lib/date.ts` — tidak pernah diturunkan dari host/UTC
- Pembuatan booking mengunci baris unit yang dipilih; submit ulasan mengunci baris booking

## Pengujian

```bash
bun run test
```

Menjalankan tiga suite terisolasi (modul yang di-mock tidak dapat bocor antar proses):

1. **Unit murni** (`src/lib`, helper pricing/images) — tanpa DB/network
2. **Service dengan mock** (chat, pairing WhatsApp) — repositories/klien AI/WAHA di-stub
3. **Integrasi repository** (`src/repositories`) — terhadap database `*_test` sekali pakai yang dibuat dan dimigrasikan harness otomatis; memerlukan Postgres yang terjangkau (`docker compose up -d db`). Harness memaksa sufiks `_test` pada nama DB dan abort selain itu, sehingga data dev Anda tidak pernah tersentuh.

GitHub Actions (`ci.yaml`) menjalankan suite yang sama plus format/lint/typecheck; `docker.yaml` membangun image, smoke-test migrasi + boot/health terhadap Postgres service, lalu menerbitkan ke GHCR.

## Struktur proyek

```
src/            kode aplikasi (layer di atas)
drizzle/        migrasi hasil generate (selalu di-commit)
docs/           runbook deployment + WhatsApp, config bucket S3
.github/workflows/  pipeline CI verify + publish GHCR
scripts/        tooling bootstrap repo (git-hook installer)
```

Git hook di `.githooks/` (dipasang oleh `bun install`) menegakkan formatting, lint, typecheck, dan Conventional Commits saat commit/push.
