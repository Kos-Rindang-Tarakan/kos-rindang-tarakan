# Setup Bot WhatsApp Admin (WAHA)

Backend mengirimkan asisten WhatsApp untuk **admin saja**: admin mengirim pesan ke nomor bot, backend memverifikasi pengirim, melampirkan snapshot KPI real-time (stok per tipe, booking pending, tiket terbuka), bertanya ke AI service (`POST /api/v1/ai/chat/whatsapp`), dan membalas di WhatsApp via WAHA. Pelanggan tidak pernah berinteraksi dengan nomor ini — keluhan pelanggan tetap masuk lewat widget web → tiket.

Gateway: **WAHA** (`devlikeapro/waha:noweb-2026.11.1`, engine NOWEB) berjalan sebagai service compose `waha`. State sesi/auth persisten di **PostgreSQL** (cluster yang sama dengan DB aplikasi; WAHA membuat database namespace-nya sendiri). Media tetap lokal di container (bot text-only v1).

## Matriks environment

| Concern                       | Dev lokal (`docker-compose.yaml`)                                             | Production (`docker-compose.prod.yaml`)                           |
| ----------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Dashboard (`:3000/dashboard`) | **Nyala** — set `WAHA_DASHBOARD_ENABLED=true` (+ username/password) di `.env` | **Mati** (default; unset)                                         |
| Swagger UI                    | **Selalu mati** (`WHATSAPP_SWAGGER_ENABLED=false` hardcoded)                  | Selalu mati                                                       |
| Kredensial dashboard          | `WAHA_DASHBOARD_USERNAME/PASSWORD` di `.env`                                  | unset (tak terpakai saat mati)                                    |
| Port                          | `127.0.0.1:3000` diterbitkan                                                  | **tidak ada yang diterbitkan** (backend memakai jaringan compose) |
| Jalur pairing                 | Scan QR dashboard                                                             | Endpoint panel admin (di bawah)                                   |

Format log mengikuti pembagian yang sama: `PRETTY` lokal, `JSON` di production (`WAHA_LOG_FORMAT`, default via interpolasi compose). Kode QR tidak pernah dicetak ke log (`WAHA_PRINT_QR=false`).

## Pairing

### Opsi A — panel admin (disarankan, works dengan dashboard mati)

Memerlukan sesi backend (`requireAdmin`):

1. `POST /api/v1/admin/whatsapp/session` — membuat sesi WAHA bila belum ada (webhook terdaftar otomatis: `http://backend:3001/api/v1/webhook/whatsapp`, event `message`, HMAC dengan `WAHA_API_KEY`) lalu memasukkannya.
2. `GET /api/v1/admin/whatsapp/qr` — mengembalikan QR _terkini_ sebagai data URI. QR WhatsApp berotasi tiap ~20 detik, jadi panel melakukan polling tiap ~15 dtk (atau tombol refresh) selama `status` adalah `SCAN_QR_CODE`; setelah terhubung mengembalikan `{status: "WORKING", qr: null}`.
3. Pindai dengan HP admin (WhatsApp → Perangkat Tertaut → Tautkan perangkat). Nomor admin sebaiknya nomor khusus yang siap hilang — WhatsApp membatasi klien tidak resminya.

### Opsi B — dashboard (kenyamanan dev lokal)

Dengan `WAHA_DASHBOARD_ENABLED=true` secara lokal: buka `http://127.0.0.1:3000/dashboard`, buat/mulai sesi `admin-kos-rindang-session` dengan konfigurasi webhook yang sama, pindai QR yang ditampilkan. Endpoint pairing backend bekerja identik setelahnya.

### Fallback ops (curl)

```bash
curl -X POST http://127.0.0.1:3000/api/sessions/ -H "X-Api-Key: $WAHA_API_KEY" \
  -d '{"name":"admin-kos-rindang-session","config":{"webhooks":[{
        "url":"http://host.docker.internal:3001/api/v1/webhook/whatsapp",
        "events":["message"],
        "hmac":{"key":"'"$WAHA_API_KEY"'"},
        "retries":{"policy":"exponential","delaySeconds":2,"attempts":4}}]}}'
curl -X POST http://127.0.0.1:3000/api/sessions/admin-kos-rindang-session/start -H "X-Api-Key: $WAHA_API_KEY"
curl -s http://127.0.0.1:3000/api/admin-kos-rindang-session/auth/qr?format=image -H "X-Api-Key: $WAHA_API_KEY"
```

Di production (backend terkontainerisasi) URL webhook di dalam konfigurasi sesi harus `http://backend:3001/api/v1/webhook/whatsapp` alih-alih bentuk `host.docker.internal`.

## Alur pesan

1. Admin mengirim pesan WhatsApp → WAHA menembakkan webhook event `message` (raw body ditandatangani HMAC-SHA512).
2. Backend memverifikasi signature, langsung ack `200 {received:true}`, lalu memproses di background (WAHA tidak pernah memblokir jawaban AI yang memakan detik; retry-nya tidak dapat menduplikasi pemrosesan karena ack cepat).
3. Allowlist pengirim: hanya `ADMIN_WHATSAPP_NUMBER` yang dijawab (pengirim NOWEB sering tiba sebagai `@lid` — backend juga memeriksa kandidat `_data.key.remoteJidAlt/remoteJid`). Chat grup dan pesan sendiri (`fromMe`) diabaikan.
4. Pesan dipersistensikan (tabel riwayat chat, pseudo-session `wa-admin-<number>`), snapshot KPI dilampirkan sebagai `information`, dan AI menjawab.
5. Jalur balasan mengikuti urutan anti-blocking WAHA: tandai seen → indikator typing + delay singkat diskalakan ukuran pesan → send. Semua panggilan presence bersifat best-effort.

## Troubleshooting

| Gejala                          | Perbaikan                                                                                                                                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel menunjukkan `FAILED`      | Ops: restart sesi (`POST /api/sessions/{name}/restart` dengan API key); bila menetap, logout + start lagi (pairing ulang).                                                                              |
| Webhook mengembalikan `401`     | Key HMAC tidak cocok — `hmac.key` webhook sesi harus sama dengan `WAHA_API_KEY` di `.env` backend.                                                                                                      |
| QR terus kedaluwarsa            | Rotasi normal (~20 dtk): ambil ulang `GET /admin/whatsapp/qr` dan pindai kode segar segera.                                                                                                             |
| Bot diam, webhook `200`         | Pengirim tidak dalam allowlist (cek nomor ternormalisasi vs `ADMIN_WHATSAPP_NUMBER`), atau pesan grup/`fromMe` (diabaikan by design). Cek log backend untuk `WhatsApp admin message processing failed`. |
| Jawaban AI tanpa angka segar    | Snapshot dibangun per pesan — bila stok tampak stale, cek `GET /admin/analytics/kpi` sepakat; backend mencatat hasil panggilan AI.                                                                      |
| Sesi hilang setelah pindah host | Sesi berada di Postgres, jadi ini hanya terjadi bila Anda me-restore snapshot DB lama — pairing ulang via Opsi A.                                                                                       |
