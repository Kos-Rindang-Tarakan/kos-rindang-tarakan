# Kos Rindang Tarakan — Frontend Web & Admin PMS

Antarmuka web resmi **Kos Rindang Tarakan** (bagian dari Capstone Asah 2026 · Tim `A26-CS003`) yang mencakup halaman katalog publik, rekomendasi tipe kamar berbasis AI, simulasi biaya sewa, pelacakan pemesanan, serta **Panel Admin Property Management System (PMS)** untuk operasional pengelola.

---

## Fitur Utama

### Sisi Publik (Calon Penghuni & Penghuni)
- **Beranda** (`/`) — Ringkasan hunian dengan pencarian cepat, koleksi tipe kamar, pratinjau **Rekomendasi Kamar AI**, alur pemesanan mandiri, pratinjau **Kalkulator Biaya Sewa**, stok unit terkini & pelacakan cepat, ulasan asli Google Maps terkurasi, serta kontak WhatsApp & peta lokasi Tarakan.
- **Katalog & Perbandingan Kamar** (`/kamar`) — Filter berdasarkan tipe, anggaran, prioritas fasilitas, dan ketersediaan stok; modal detail kamar lengkap dengan galeri foto dan daftar nomor unit tersedia; serta matriks perbandingan berdampingan 2–3 tipe kamar (`Ekonomi`, `Deluxe`, `Exclusive`).
- **Rekomendasi Kamar AI** (`/rekomendasi`) — Form 6 faktor profil calon penghuni (kategori pekerjaan, jenis kelamin, alasan utama memilih kos, fasilitas tambahan incaran, usia, dan jarak ke tempat kerja/kampus) yang menghasilkan peringkat *Match Score*, fasilitas cocok, saran *add-ons*, serta aksi cepat ke detail kamar, kalkulator, atau booking langsung.
- **Kalkulator Biaya Sewa** (`/kalkulator`) — Simulasi estimasi total biaya sewa (`1–24` bulan) lengkap dengan fasilitas tambahan bulanan dan harian (*add-ons*) beserta rincian transparan yang bisa langsung dibawa ke formulir pemesanan.
- **Booking Mandiri** (Modal Global) — Formulir pengajuan pemesanan dengan pemilihan nomor unit tersedia, penahanan stok sementara (*soft-hold*), estimasi biaya otomatis, batas konfirmasi zona waktu WITA (`Asia/Makassar`), dan tautan konfirmasi ke WhatsApp Admin.
- **Pelacakan Status & Ulasan Pasca-Sewa** (`/lacak-booking`) — Pelacakan progres pengajuan melalui kode booking (lengkap dengan kode unit kamar) serta pengisian ulasan evaluasi tertutup setelah masa sewa selesai (`COMPLETED`).
- **Asisten Chatbot Web** (Widget Mengambang) — Tanya jawab cepat dengan dukungan render Markdown/tabel GFM dan *quick prompts* awal untuk info kamar, simulasi, pemesanan, eskalasi keluhan fasilitas, serta fallback kontak WhatsApp Admin.

### Panel Admin PMS (`/admin/*`, Khusus Role `ADMIN`)
- **Autentikasi Sesi** (`/login`) — Masuk menggunakan cookie sesi Better Auth (`withCredentials: true`) dengan route guard [`ProtectedRoute`](./src/routes/ProtectedRoute.tsx).
- **Ringkasan Operasional** (`/admin`) — Ringkasan KPI okupansi & operasional, pengajuan booking terbaru, serta daftar tiket keluhan terbuka.
- **Manajemen Booking PMS** (`/admin/bookings`) — Filter status (*Menunggu Konfirmasi*, *Disetujui*, *Selesai*, *Ditolak*), tampilan nomor unit (`unit_code`), pencarian lokal, serta aksi validasi (*Setujui*, *Tolak dengan alasan wajib*, *Tandai Selesai*).
- **Master Data Tipe & Unit Kamar** (`/admin/rooms`) — Tambah, edit, dan hapus tipe kamar; konversi otomatis & unggah thumbnail/galeri WebP ke object storage via presigned URL; serta pengelolaan daftar nomor unit & status hunian per tipe kamar melalui modal **Kelola Unit**.
- **Master Data Fasilitas Tambahan** (`/admin/addons`) — Tambah, edit, dan hapus layanan tambahan (*Per Bulan* / *Per Hari*).
- **Tiket Keluhan Penghuni** (`/admin/tickets`) — Daftar laporan keluhan fasilitas yang diteruskan otomatis dari Asisten Chat Website lengkap dengan ringkasan/prioritas AI serta aksi *Tandai Selesai*.
- **Ulasan & Analisis Sentimen Internal** (`/admin/reviews`) — Ringkasan dan filter sentimen (*Positif*, *Negatif*, *Netral*, *Menunggu Analisis*), daftar evaluasi internal pasca-sewa, serta aksi **Backfill Analisis Sentimen** untuk ulasan yang belum teranalisis.
- **Analitik & Prediksi Okupansi** (`/admin/analytics`) — Ringkasan KPI operasional serta grafik historis vs proyeksi tingkat okupansi bulanan (`1`–`6` bulan ke depan) beserta rentang kepercayaan dan peringatan model dari backend.
- **Koneksi Bot WhatsApp Admin** (`/admin/whatsapp`) — Pemantauan status sesi WhatsApp Admin dan pemindaian kode QR otomatis (*auto-polling*) untuk menautkan perangkat Bot WhatsApp Kos Rindang.

---

## Tech Stack

- **Runtime & Package Manager**: [Bun](https://bun.sh/)
- **Framework UI**: React 19 + TypeScript (Strict Mode) + Vite 8
- **Styling & Ikon**: Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react`
- **Routing & State**: React Router v7 (`react-router-dom`) + Zustand v5
- **HTTP Client**: Axios (dengan interceptor normalisasi `ApiRequestError`, timeout AI/backfill khusus, & penanganan sesi `401`)
- **Linter & Testing**: Oxlint (`oxlint`) + `bun test`

---

## Memulai Secara Lokal

### 1. Prasyarat
- [Bun](https://bun.sh/) terpasang di sistem.
- *(Opsional)* Backend `kos-rindang-backend` berjalan di `http://localhost:3001` jika ingin menjalankan dengan API asli (`VITE_USE_MOCK=false`).

### 2. Instalasi & Konfigurasi Environment
```bash
bun install
cp .env.example .env
```

Konfigurasi variabel pada `.env`:

| Variabel | Default (`.env.example`) | Keterangan |
| :--- | :--- | :--- |
| `VITE_USE_MOCK` | `true` | `true` memakai fixture lokal `src/mocks/`; `false` terhubung ke backend via `VITE_API_BASE_URL` |
| `VITE_API_BASE_URL` | `http://localhost:3001/api/v1` | Base URL backend API Kos Rindang |
| `VITE_S3_PUBLIC_BASE_URL` | `http://localhost:9000/kos-rindang-assets` | Base URL publik S3/RustFS/R2 untuk menampilkan object key gambar kamar di mode live |

### 3. Menjalankan Dev Server
```bash
bun run dev
```
Aplikasi akan tersedia di `http://localhost:5173`.

---

## Daftar Script (`package.json`)

| Perintah | Deskripsi |
| :--- | :--- |
| `bun run dev` | Menjalankan Vite development server dengan HMR |
| `bun run typecheck` | Memeriksa tipe TypeScript tanpa menghasilkan file build (`tsc -b --noEmit`) |
| `bun run lint` | Menjalankan pengecekan lint dengan `oxlint` |
| `bun run test` | Menjalankan suite test (`bun test`) di folder `tests/` (helper, kontrak service, Zustand store, SEO/sitemap, dan SSR komponen UI) |
| `bun run build` | Build produksi ke folder `dist/` (`tsc -b && vite build`) beserta generate halaman HTML statis SEO |
| `bun run preview` | Pratinjau hasil build produksi secara lokal |

---

## Peta Route Aplikasi

| Path | Akses | Halaman |
| :--- | :--- | :--- |
| `/` | Publik | [`HomePage`](./src/pages/HomePage.tsx) |
| `/kamar` | Publik | [`RoomsPage`](./src/pages/RoomsPage.tsx) |
| `/rekomendasi` | Publik | [`RecommendationPage`](./src/pages/RecommendationPage.tsx) |
| `/kalkulator` | Publik | [`CalculatorPage`](./src/pages/CalculatorPage.tsx) |
| `/lacak-booking` | Publik | [`TrackBookingPage`](./src/pages/TrackBookingPage.tsx) |
| `/login` | Publik (`noindex`) | [`LoginPage`](./src/pages/LoginPage.tsx) |
| `/admin` | Admin (`ADMIN`) | [`AdminOverviewPage`](./src/pages/admin/AdminOverviewPage.tsx) |
| `/admin/bookings` | Admin (`ADMIN`) | [`AdminBookingsPage`](./src/pages/admin/AdminBookingsPage.tsx) |
| `/admin/rooms` | Admin (`ADMIN`) | [`AdminRoomsPage`](./src/pages/admin/AdminRoomsPage.tsx) |
| `/admin/addons` | Admin (`ADMIN`) | [`AdminAddonsPage`](./src/pages/admin/AdminAddonsPage.tsx) |
| `/admin/tickets` | Admin (`ADMIN`) | [`AdminTicketsPage`](./src/pages/admin/AdminTicketsPage.tsx) |
| `/admin/reviews` | Admin (`ADMIN`) | [`AdminReviewsPage`](./src/pages/admin/AdminReviewsPage.tsx) |
| `/admin/analytics` | Admin (`ADMIN`) | [`AdminAnalyticsPage`](./src/pages/admin/AdminAnalyticsPage.tsx) |
| `/admin/whatsapp` | Admin (`ADMIN`) | [`AdminWhatsappPage`](./src/pages/admin/AdminWhatsappPage.tsx) |

---

## SEO & Pre-rendering Halaman Statis

Konfigurasi SEO terpusat di [`src/config/seoMetadata.ts`](./src/config/seoMetadata.ts) dan [`src/config/seoBuildPlugin.ts`](./src/config/seoBuildPlugin.ts):
- Saat `bun run build`, plugin Vite `seoStaticPagesPlugin()` menghasilkan file HTML statis dengan tag `<title>`, meta description, canonical URL, Open Graph (kompatibel pratinjau WhatsApp `< 300 KB`), Twitter Card, dan JSON-LD (`LodgingBusiness`, `WebSite`, `WebPage`, `BreadcrumbList`) untuk `index.html`, `kamar.html`, `rekomendasi.html`, `kalkulator.html`, `lacak-booking.html`, dan `login.html`.
- Saat navigasi SPA di browser, hook [`useRouteSeo`](./src/utils/useRouteSeo.ts) otomatis menyinkronkan metadata dokumen di `<head>`.
- `public/sitemap.xml`, `public/robots.txt`, `index.html`, dan `vercel.json` (`cleanUrls: true` serta header `X-Robots-Tag: noindex, nofollow` untuk `/login` dan `/admin/*`) dijaga tetap sinkron melalui [`tests/seoMetadata.test.ts`](./tests/seoMetadata.test.ts).

---

## Struktur Direktori

```text
├── .github/workflows/          # GitHub Actions CI/CD & Vercel deploy (Bun + Vercel CLI)
├── docs/                       # Dokumentasi status integrasi, brand kit, dan referensi proyek
├── public/
│   ├── images/                 # Aset gambar brand, foto properti, & avatar ulasan Google Maps
│   ├── robots.txt              # Aturan crawl mesin pencari
│   └── sitemap.xml             # Peta situs rute publik terindeks (sinkron dengan seoMetadata.ts)
├── tests/                      # Unit, service contract, store, SEO, & SSR UI tests (bun test)
├── vercel.json                 # Clean URLs, header noindex (/login, /admin), & rewrite SPA Vercel
└── src/
    ├── api/                    # Konfigurasi Axios Client, timeout, & normalisasi error API
    ├── components/             # Komponen UI modular (ui, layout, home, rooms, recommendation, calculator, tracking, chat, modals, admin)
    ├── config/                 # Konstanta situs, kontak resmi, metadata SEO, & Vite SEO plugin
    ├── data/                   # Data statis kurasi ulasan Google Maps (googleReviews.json)
    ├── layouts/                # Wrapper layout Publik & Admin
    ├── mocks/                  # Fixture JSON statis untuk mode VITE_USE_MOCK=true
    ├── pages/                  # Halaman route publik & admin PMS
    ├── routes/                 # Definisi React Router & ProtectedRoute
    ├── services/               # Service Layer (switching antara Mock JSON dan Axios Client)
    ├── stores/                 # State management Zustand per domain & deduplikasi request
    ├── styles/                 # Tailwind CSS v4 & design tokens Kos Rindang
    ├── types/                  # Kontrak TypeScript sesuai spesifikasi API
    └── utils/                  # Formatter rupiah/WITA, konversi WebP, markdown chat, SEO, & mapping status
```

---

## CI/CD & Deployment (GitHub Actions + Vercel)

Workflow CI/CD tersedia pada [.github/workflows/ci-cd.yml](./.github/workflows/ci-cd.yml) menggunakan **Bun** (`bun.lock`) dan **Vercel CLI** (`--prebuilt`):

1. **Tahap `ci` (`CI (Lint, Typecheck & Test)`)**: menjalankan `bun install --frozen-lockfile`, `bun run lint`, `bun run typecheck`, dan `bun run test`.
2. **Tahap `deploy` (`Build & Deploy (Vercel)`)**: hanya berjalan bila seluruh pemeriksaan pada job `ci` lulus:
   - **Pull Request / push branch selain `main`**: `vercel pull --environment=preview` → `vercel build` → `vercel deploy --prebuilt`.
   - **Push / merge ke `main`**: `vercel pull --environment=production` → `vercel build --prod` → `vercel deploy --prebuilt --prod`.
   - URL hasil deployment dicetak di output log dan ringkasan workflow (`GITHUB_STEP_SUMMARY`).

### Secrets & Environment Variables yang Diperlukan
- **GitHub Repository Secrets (`Settings → Secrets and variables → Actions`)**:
  - `VERCEL_TOKEN`
  - `VERCEL_ORG_ID`
  - `VERCEL_PROJECT_ID`
- **Vercel Dashboard Environment Variables** (diatur per environment `Preview` dan `Production`): `VITE_USE_MOCK`, `VITE_API_BASE_URL`, dan `VITE_S3_PUBLIC_BASE_URL`.

---

## Dokumentasi Terkait

- [AGENTS.md](./AGENTS.md) — Panduan arsitektur, aturan kontrak API, dan checklist commit frontend.
- [docs/status-integrasi-backend.md](./docs/status-integrasi-backend.md) — Catatan status kesiapan integrasi endpoint backend & aset gambar.
- [BRAND_GUIDELINES.md](./docs/kos-rindang-tarakan-brand-kit-final/BRAND_GUIDELINES.md) — Panduan identitas visual dan palet warna Kos Rindang Tarakan.
