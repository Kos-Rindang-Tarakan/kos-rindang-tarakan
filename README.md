<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="kos-rindang-frontend/public/images/logo-transparent-gold.png" />
    <source media="(prefers-color-scheme: light)" srcset="kos-rindang-frontend/public/images/logo-transparent-green.png" />
    <img src="kos-rindang-frontend/public/images/logo-transparent-green.png" alt="Logo Kos Rindang Tarakan" width="240" />
  </picture>
</p>

<h1 align="center">Kos Rindang Tarakan</h1>

Platform web terintegrasi untuk **Kos Rindang Tarakan** (Tarakan, Kalimantan Utara): kanal informasi & pemesanan mandiri untuk calon penghuni plus Property Management System (PMS) untuk admin — dengan bantuan AI di chat, rekomendasi, analisis sentimen, dan forecasting okupansi. Proyek Capstone **ASAH 2026 · Tim A26-CS003**.

## Repositori

Workspace ini adalah meta-root di atas tiga repositori Git yang independen:

| Folder                                               | Stack                                                             | Fungsi                                                                                                      |
| ---------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [`kos-rindang-frontend/`](kos-rindang-frontend/)     | React 19 + Vite + Tailwind v4 (Vercel)                            | Situs publik (katalog, kalkulator, rekomendasi, pelacakan, ulasan, widget chat) + Panel Admin PMS           |
| [`kos-rindang-backend/`](kos-rindang-backend/)       | Bun + Express 5 + Drizzle/PostgreSQL (image GHCR)                 | REST API (`/api/v1`): booking soft-hold per unit fisik, operasi admin, orkestrasi AI/WAHA, persistensi chat |
| [`kos-rindang-ai-service/`](kos-rindang-ai-service/) | FastAPI + ChromaDB + IndoBERT/LinearSVC/Holt-Winters (image GHCR) | Intent routing + hybrid RAG chat, klasifikasi sentimen, rekomendasi kamar, forecasting okupansi             |

Layanan pendukung (profil compose, semuanya loopback/internal di production): PostgreSQL, RustFS/S3 (dev) atau S3/R2 eksternal (prod), dan **WAHA** (engine NOWEB) untuk asisten WhatsApp khusus admin. Server LLM fallback lokal dapat berjalan di VM terpisah (Instabox) — lihat README AI service.

## Arsitektur

```
┌────────────────────────────┐        ┌─────────────────────────────┐        ┌────────────────────────┐
│ Frontend (Vercel)          │  HTTPS │ Backend (VPS, image GHCR)   │  axios │ AI Service (GHCR)      │
│ SPA React · publik + PMS   │ ─────▶ │ Express API · auth · aturan │ ─────▶ │ FastAPI: chat/RAG,     │
│ Switch VITE_USE_MOCK       │  Axios │ tx soft-hold · presigned S3 │        │ sentiment, recommend,  │
└────────────────────────────┘        └──────┬───────────────┬──────┘        │ forecast             │
                                             │               │               └────────────▲───────────┘
                          ┌──────────────────┘               └──────────────┐            │ Agnes AI API
                          ▼                                                 ▼            │ (+ fallback LLM lokal
                   PostgreSQL (Drizzle)                            WAHA (NOWEB)           di VM Instabox)
                   rooms/units, bookings,                          Bot WhatsApp Admin
                   reviews, tickets, chat                          (webhook + sendText)
                   history, sessions
                                             │
                                             └────▶ Object storage (RustFS dev / R2 prod) untuk foto kamar
```

**Alur utama**

1. **Booking tamu** — pilih _unit fisik tertentu_ dari katalog real-time → soft-hold (24 jam, baris unit terkunci, aman dari race) → konfirmasi WhatsApp 1-tap opsional → admin approve/reject/complete di PMS → stok publik berkurang otomatis dari okupansi unit.
2. **Chat AI (web + WhatsApp)** — backend menyimpan sesi/pesan, melampirkan snapshot stok real-time (web) atau snapshot KPI (WhatsApp admin), meneruskan ke AI service; keluhan fasilitas dieskalasi menjadi tiket terstruktur.
3. **Ulasan** — hanya booking `COMPLETED` yang boleh ulasan; sentimen diklasifikasikan AI service saat submit (best-effort) dengan endpoint backfill admin untuk yang terlewat.
4. **Analitik** — PMS mengonsumsi KPI hasil hitung backend dan meneruskan permintaan forecast ke Holt-Winters AI service.

## Mulai Cepat (lokal, ketiganya)

```bash
# 1. Infrastruktur (Postgres + RustFS)
cd kos-rindang-backend
docker compose up -d db s3-storage

# 2. Backend
bun install
cp .env.example .env            # isi semua nilai wajib
bun run db:migrate
bun run db:seed                 # user admin (dari env ADMIN_*) + katalog + 46 unit (40 terisi seed, 6 kosong)
bun run dev                     # http://127.0.0.1:3001/api/v1/health

# 3. AI service (opsional — wajib untuk chat/rekomendasi/forecast)
cd ../kos-rindang-ai-service
docker compose --profile ai up -d   # atau: uv venv && uv pip install -r requirements.txt && uv run uvicorn app.main:app --port 8000

# 4. Frontend
cd ../kos-rindang-frontend
bun install
cp .env.example .env            # set VITE_USE_MOCK=false + VITE_API_BASE_URL=http://localhost:3001/api/v1
bun run dev                     # http://localhost:5173
```

WhatsApp (WAHA) bersifat opsional secara lokal: `docker compose --profile waha up -d` di repo backend, lalu hubungkan lewat panel admin — lihat [`docs/whatsapp-setup.md`](kos-rindang-backend/docs/whatsapp-setup.md).

## Dokumentasi

- **[Panduan Pengguna](docs/user-guide.md)** — Panduan operasional Customer & Admin
- **[Kamus Data](docs/data-dictionary.md)** — Entitas, field, kontrak AI, silsilah data sintetis
- README per repo (Untuk Menjalankan Aplikasi): [frontend](kos-rindang-frontend/README.md) · [backend](kos-rindang-backend/README.md) · [AI service](kos-rindang-ai-service/README.md)
- Runbook backend: [deployment](kos-rindang-backend/docs/deployment.md) · [WhatsApp](kos-rindang-backend/docs/whatsapp-setup.md)
- Kontrak API: dikelola di **koleksi Bruno** (file `openapi.yaml` backend adalah export lokalnya yang di-gitignore); spesifikasi AI service di `kos-rindang-ai-service/api-specs/`

## Penyimpangan dari Project Plan awal

Dicatat apa adanya terhadap [`kos-rindang-frontend/docs/` (Project Plan)](https://docs.google.com/document/d/1tVVxuMQQK529IgQm9HjdKbS0Zif2IbEoqY29NB8SRh0/edit):

- **WhatsApp**: terimplementasi sebagai **bot admin WAHA** (pertanyaan stok/KPI dijawab via AI service), bukan intake pelanggan WhatsApp Cloud API. Keluhan pelanggan tetap masuk lewat widget web → tiket.
- **Rekomendasi**: model AI **tidak memiliki input anggaran** (prototipe 2 kelas `Exclusive`/`Standar` yang dilatih dari 40 profil sintetis, permutation p = 0.229 — belum terbukti lebih baik dari tebakan acak). Form frontend karenanya hanya menanyakan enam faktor kuesioner, dan disclaimer model diteruskan apa adanya.
- **Forecasting**: model Holt-Winters MVP, valid untuk `date` 2026-11-01…2027-04-30 dengan maksimal 6 bulan ke depan; perlu dilatih ulang dengan riwayat nyata yang lebih panjang sebelum dipakai produksi.
- **Dasbor Streamlit**: DASBOR BISNIS STREAMLIT adalah deployment tim DS terpisah (https://dashboard-kost-rindang.streamlit.app/, Streamlit Cloud) di atas dataset DS sendiri — bukan bagian dari stack container; halaman Analytics & Reviews PMS adalah permukaan data-live untuk admin.
- **Hosting frontend**: **Vercel** (bukan Netlify); backend/AI di VPS via image GHCR dengan production compose yang terikat loopback.

## Kejujuran data

Data katalog (tipe kamar, harga, fasilitas, kode unit) adalah data UMKM nyata. Riwayat okupansi, chat, sentimen, dan dataset pelatihan rekomendasi/forecast adalah **sintetis `[DATA_DUMMY]`**, dilabeli apa adanya di mana pun muncul — lihat [Kamus Data](docs/data-dictionary.md) untuk silsilah dan batasannya.

## Model ML

Dalam proyek ini ada total 6 model Machine Learning yaitu Intent Classification (IndoBERT dan TF-IDF + LinearSVC), Sentiment Analysis (IndoBERT dan TF-IDF + LinearSVC), Occupancy Forecasting (HoltWinters), Multi Classification for Recommendation (LogReg).

| Tugas                                   | Model                        | File / Tautan                                                                                                                                                                                                    |
| --------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Intent Classification                   | IndoBERT                     | [Google Drive (bobot model)](https://drive.google.com/drive/folders/1pZgHVZF8QgLw3a4jmuEz8-xTh-calNXI?usp=sharing) · [Konfigurasi & Tokenizer](kos-rindang-ai-service/models/intent_indobert_best/)              |
| Intent Classification                   | TF-IDF + LinearSVC           | [`intent_tfidf_linearsvc.joblib`](kos-rindang-ai-service/models/intent_tfidf_linearsvc_best/intent_tfidf_linearsvc.joblib)                                                                                       |
| Sentiment Analysis                      | IndoBERT                     | [Google Drive (bobot model)](https://drive.google.com/drive/folders/18-0NISEBEGvwACzfJv0Ii4IYLYW_GPIS?usp=sharing) · [Konfigurasi & Tokenizer](kos-rindang-ai-service/models/sentiment_indobert_best/)           |
| Sentiment Analysis                      | TF-IDF + LinearSVC           | [`sentiment_tfidf_linearsvc.joblib`](kos-rindang-ai-service/models/sentiment_tfidf_linearsvc_best/sentiment_tfidf_linearsvc.joblib)                                                                              |
| Occupancy Forecasting                   | Holt-Winters                 | [`forecast_okupansi.joblib`](kos-rindang-ai-service/models/forecast_holtwinters_best/forecast_okupansi.joblib)                                                                                                   |
| Multi Classification for Recommendation | Logistic Regression (LogReg) | [`model_rekomendasi.joblib`](kos-rindang-ai-service/models/recommendation_logreg_best/model_rekomendasi.joblib)                                                                                                  |

