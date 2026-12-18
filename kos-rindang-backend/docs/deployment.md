# Deployment Production

Production berjalan sebagai stack Docker Compose satu host (`docker-compose.prod.yaml`): backend, AI service, WAHA, dan Postgres pada satu jaringan internal. Object storage bersifat **eksternal** (R2/AWS S3) — tidak ada service storage yang berjalan di production. Port backend terikat loopback saja; reverse proxy host (Nginx/Caddy) mengakhiri TLS dan menjadi front-nya.

## Topologi

```
Internet ──HTTPS──▶ Reverse proxy host ──▶ 127.0.0.1:3001 backend (ghcr.io/kos-rindang-tarakan/kos-rindang-backend)
                                              │
                        jaringan compose ─────┼── ai-service:8000 (ghcr.io/kos-rindang-tarakan/ai-service)
                                              ├── waha:3000 (devlikeapro/waha:noweb)
                                              └── db:5432 (postgres, tidak diterbitkan)
S3/R2 eksternal ◀── presigned upload backend / media WAHA tetap lokal (bot text-only)
```

Hanya port backend yang diterbitkan, dan hanya di loopback. DB, AI service, dan WAHA **tidak memiliki port terpublikasi** di production — setiap hop bersifat internal jaringan compose, termasuk webhook WAHA (`http://backend:3001/api/v1/webhook/whatsapp`).

## Prasyarat

- Docker + Compose v2 di server
- Ruang disk bebas ~4 GB untuk pull image (AI service ≈1,4 GB, WAHA ≈0,5 GB) dan headroom RAM ~2 GB (model AI + WAHA NOWEB)
- Akses pull GHCR: bila package bersifat privat, `docker login ghcr.io` dengan token `read:packages` terlebih dahulu
- Reverse proxy dengan sertifikat TLS untuk domain API Anda

## First deploy

```bash
# 1. Siapkan file env di server (tidak pernah di-commit):
cp .env.production.example .env        # isi setiap nilai wajib
cp ai-service.env.example ai-service.env   # isi kunci Agnes/Instabox, nilai tanpa kutip

# 2. Pull image
docker compose -f docker-compose.prod.yaml pull

# 3. Migrasi (one-off, image backend yang sama)
docker compose -f docker-compose.prod.yaml --profile migrate run --rm backend-migrate

# 4. Seed admin pertama + katalog (one-off; idempoten)
docker compose -f docker-compose.prod.yaml --profile migrate run --rm backend-migrate bun dist/seed.js

# 5. Jalankan stack
docker compose -f docker-compose.prod.yaml up -d

# 6. Verifikasi
curl http://127.0.0.1:3001/api/v1/health
docker compose -f docker-compose.prod.yaml exec backend \
  bun -e "const r = await fetch('http://ai-service:8000/api/v1/ai/health'); console.log(r.status)"
docker compose -f docker-compose.prod.yaml logs -f backend
```

Lalu pairing WhatsApp dari panel admin (lihat [whatsapp-setup.md](whatsapp-setup.md)) dan arahkan reverse proxy ke `127.0.0.1:3001`.

## Catatan environment

- Hostname internal dipaksakan oleh file compose (`DB_HOST=db`, `AI_SERVICE_URL=http://ai-service:8000`, `WAHA_BASE_URL=http://waha:3000`, `WHATSAPP_WEBHOOK_URL=http://backend:3001/api/v1/webhook/whatsapp`) — nilai `.env` untuk ini hanya penting untuk run non-compose.
- `BETTER_AUTH_URL` harus origin publik dari proxy; `CORS_ORIGINS` origin frontend. POST auth yang membawa cookie memerlukan header `Origin` valid yang cocok dengan `trustedOrigins`.
- Sesi WAHA berada di cluster Postgres yang sama (WAHA membuat database namespace-nya sendiri; database entry pada URL-nya adalah DB maintenance `postgres`) — jadi backup DB di bawah juga mencakup state pairing WhatsApp.
- `WAHA_DASHBOARD_ENABLED` default mati via interpolasi compose; biarkan unset di production.
- Bila Anda men-pin `BACKEND_IMAGE_TAG`/`AI_IMAGE_TAG` (disarankan setelah first deploy), update dan rollback adalah perubahan env, bukan edit file.

## Prosedur update

```bash
# Di .env: set BACKEND_IMAGE_TAG=sha-<short baru> (dan AI_IMAGE_TAG bila ikut berubah)
docker compose -f docker-compose.prod.yaml pull backend ai-service
# Migrasi SEBELUM backend dibuat ulang:
docker compose -f docker-compose.prod.yaml --profile migrate run --rm backend-migrate
docker compose -f docker-compose.prod.yaml up -d backend ai-service
curl http://127.0.0.1:3001/api/v1/health
```

Image diterbitkan oleh GitHub Actions pada setiap push `main` (`sha-<short>` + `latest`) dan pada tag `v*.*.*` (semver). Pin ke tag `sha-` adalah jalur yang reproducibel.

## Rollback

Set tag `sha-` sebelumnya di `.env` lalu `up -d` service terkait. Peringatan: migrasi bersifat forward-only — rollback kode melewati batas migrasi memerlukan kode sebelumnya toleran terhadap skema baru (migrasi aditif aman; kolom yang di-drop tidak). Pin _sebelum_ men-deploy migrasi yang Anda pedulikan.

## Backup

- **Database**: volume `db_data` — jadwalkan `pg_dump` dari container db (ini juga mencakup state sesi WAHA, yang berada di Postgres).
- **Object storage**: versioning/lifecycle milik provider eksternal; foto kamar adalah upload, bukan data hasil generate.
- **File env**: simpan `.env` + `ai-service.env` server di password manager — semua secret ada di sana (auth, DB, S3, AI, WAHA).

## Troubleshooting

| Gejala                 | Periksa                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Backend langsung exit  | `docker compose logs backend` — validasi config mencantumkan setiap env yang hilang/tidak valid per nama                           |
| `/health` 503          | DB tak terjangkau: ping dari `exec backend` atau `logs db`; profil migrasi sudah dijalankan?                                       |
| Chat/rekomendasi 502   | Log AI service (`logs ai-service`); ~30 dtk pertama setelah start adalah pemuatan model (its `503` menjadi `502` kita)             |
| Bot WhatsApp diam      | `GET /admin/whatsapp/session` (panel atau curl dengan cookie admin) — lihat [whatsapp-setup.md](whatsapp-setup.md)                 |
| Gambar 403 saat upload | PUT presigned langsung ke bucket: cek CORS bucket mengizinkan origin frontend Anda untuk `PUT` + `Content-Type` (lihat `docs/s3/`) |
