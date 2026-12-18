# Kamus Data — Kos Rindang Tarakan

Referensi field kanonik untuk sistem terpadu (PostgreSQL backend + kontrak AI service). Tipe mengacu ke level TypeScript/PostgreSQL; uang adalah integer rupiah (IDR), tidak pernah float.

## Entitas (PostgreSQL, via Drizzle)

### `rooms` — tipe kamar (katalog)

| Field | Tipe | Catatan |
|---|---|---|
| `id` | text PK | UUID |
| `name` | text, unique | `Ekonomi` · `Deluxe` · `Exclusive` (+ tipe kustom buatan admin) |
| `description` | text, nullable | Copy halaman detail publik |
| `monthly_price` | integer > 0 | Harga sewa bulanan (Rp) |
| `facilities` | text[] | Label fasilitas untuk katalog publik, mis. `AC`, `WiFi gratis` |
| `thumbnail_key` | text, nullable | **Object key** S3 (tidak pernah URL); diekspansi via `S3_PUBLIC_BASE_URL` saat dibaca |
| `gallery_keys` | text[] | Object key S3 untuk galeri kamar |

> Jumlah **unit tidak disimpan di sini** — diturunkan dari `room_units` (lihat di bawah).

### `room_units` — kamar fisik

| Field | Tipe | Catatan |
|---|---|---|
| `id` | text PK | UUID |
| `room_id` | FK → `rooms` (restrict) | Tipe kamar induk |
| `code` | text | Kode unit dunia nyata (`E01…E05`, `D01…D26`, `X01…X15`); contoh chat/AI memakai kode seperti `D10` |
| `status` | enum `ACTIVE` / `INACTIVE` | `INACTIVE` = maintenance/tidak tersedia; dikecualikan dari daftar publik dan stok |

Constraint unik: `(room_id, code)`. Okupansi **diturunkan**: unit *terisi* bila memiliki booking `APPROVED`, *soft-held* bila memiliki `PENDING_SOFT_HOLD` yang belum kedaluwarsa, selain itu *kosong*.

### `bookings` + `booking_addons`

| Field | Tipe | Catatan |
|---|---|---|
| `id` | text PK | UUID |
| `booking_code` | text, unique | Format `KRT-YYYYMMDD-XXXXXX` (tanggal = WITA saat dibuat, sufiks acak 6 karakter tanpa `0/O/1/I` yang ambigu) |
| `status` | enum | `PENDING_SOFT_HOLD` → `APPROVED` → `COMPLETED`; atau `REJECTED` |
| `customer_name` / `customer_phone` / `occupation` | text | Identitas kontak dari tamu (tamu tidak punya akun) |
| `room_id` | FK → `rooms` | **Tipe** kamar |
| `assigned_unit_id` | FK → `room_units`, nullable | Unit fisik spesifik; nullable hanya untuk riwayat pra-unit |
| `check_in_date` | date `YYYY-MM-DD` | Tidak boleh di masa lalu (kalender WITA) |
| `duration_months` | integer ≥ 1 | |
| `total_estimated_cost` | integer | Total dari pricing engine (kamar + add-on bulanan + estimasi harian) |
| `soft_hold_expires_at` | timestamptz | Dibuat + 24 jam; kedaluwarsa melepaskan unit otomatis (tanpa job sapu) |
| `admin_note` / `rejection_reason` | text, nullable | Diisi saat approve / reject (alasan wajib saat reject) |

`booking_addons` adalah **snapshot harga** (edit add-on tidak pernah menulis ulang riwayat): `unit_price`, `pricing_unit`, `quantity`, `billed_periods`, `amount` (check: `unit_price × quantity × billed_periods = amount`).

### `reviews`

| Field | Tipe | Catatan |
|---|---|---|
| `id` | text PK | |
| `booking_id` | FK → `bookings`, **unique** | Satu ulasan per booking |
| `rating` | integer 1–5 | Check DB ditegakkan |
| `comment` | text | ≥ 1 karakter (enrichment AI juga mensyaratkan 3–1500 karakter ter-trim dengan alfanumerik) |
| `sentiment` | enum `POSITIF` / `NEGATIF` / `NETRAL`, nullable | `null` sampai enrichment AI; `NETRAL` dicadangkan (model saat ini biner) |
| `confidence_score` | real 0–1, nullable | Dari model sentimen |

Syarat: hanya booking `COMPLETED`, tepat satu kali. Sentimen diklasifikasikan saat submit (best-effort) dan dapat di-backfill admin.

### `tickets` — keluhan fasilitas dari chatbot web

| Field | Tipe | Catatan |
|---|---|---|
| `sender_contact` | text | `session_id` widget web |
| `message` | text | Pesan asli pengguna (selalu disimpan) |
| `priority` / `category` / `room_number` / `summary` | text, nullable | Payload terstruktur dari intent router AI (`HIGH`, `keluhan_fasilitas`, kode unit, …) |
| `status` | enum `OPEN` / `RESOLVED` | |
| `resolved_at` | timestamptz, nullable | Dic stempel saat resolve |

Pelanggan mencapai tiket hanya via eskalasi widget web. Kanal WhatsApp khusus admin dan tidak pernah membuat tiket.

### `chat_sessions` / `chat_messages` — riwayat percakapan

| Tabel | Field kunci | Catatan |
|---|---|---|
| `chat_sessions` | `id` (= session_id), `booking_code`, `user_room_number` | Web: dari klien atau UUID backend. WhatsApp admin: pseudo-session `wa-admin-<number>`, tanpa konteks booking |
| `chat_messages` | `seq` (bigserial identity), `session_id` FK cascade, `role` (`USER`/`ASSISTANT`), `content`, `intent`, `llm_provider`, `ticket_created` | `seq` menjamin urutan stabil dalam satu timestamp transaksi |

AI service **stateless** (single-turn): riwayat disimpan untuk audit/konteks admin, tidak dikirim balik ke model.

### `addons` — fasilitas tambahan opsional

| Field | Tipe | Catatan |
|---|---|---|
| `name` | text, unique | mis. `Extra Bed` |
| `price` | integer > 0 | Rp per unit-periode |
| `pricing_unit` | enum `MONTH` / `DAY` | Add-on bulanan ditagih × durasi; harian × `quantity × estimated_days` |

`Extra Bed` (Rp 20.000/hari) adalah add-on harian hasil seed.

## Nilai turunan (tidak pernah disimpan)

| Nilai | Turunan |
|---|---|
| `total_units` (DTO) | `count(room_units)` untuk tipe tersebut |
| `available_stock` | Unit ACTIVE − unit terisi berbeda (approved ∪ pending belum kedaluwarsa) |
| `occupancy_rate_percentage` | terisi ÷ unit ACTIVE × 100, 1 desimal |
| Total `pricing` | Pricing engine murni `src/services/pricing.ts` (bulan kamar + baris add-on) |
| `can_submit_review` | booking `COMPLETED` **dan** belum ada baris ulasan |

## Kontrak AI service (ringkasan)

Skema lengkap: `openapi.yaml` backend (export Bruno) dan `kos-rindang-ai-service/api-specs/`.

| Endpoint | Request (backend → AI) | Response (AI → backend) |
|---|---|---|
| `POST /api/v1/ai/chat` | `{message, session_id, channel:"web", room_stock_snapshot{nama→tersedia}, user_room_number?}` | `{session_id, intent, action, reply, llm_provider, escalate_to_admin, ticket_payload?, …}` |
| `POST /api/v1/ai/chat/whatsapp` | `{message, information?}` (string JSON/teks snapshot ≤8000 karakter) | `{reply, llm_provider, retrieved_doc_ids}` |
| `POST /api/v1/ai/sentiment` | `{review_text, booking_id?, booking_status?, room_type?}` | `{sentiment: "Positif"\|"Negatif", confidence, …}` |
| `POST /api/v1/ai/recommend` | `{occupation_category, gender, main_reason, desired_extra_facility, age 15–80, distance_to_work_km 0–100}` | `{recommended_type, room_types[], probabilities{}, warnings[]}` — **tanpa field `note`** (dihapus upstream) |
| `POST /api/v1/ai/forecast` | `{months_ahead 1–6, date YYYY-MM-DD}` | `{total_rooms, historical[12], forecast[], warnings[]}` |

Kontrak kegagalan backend: setiap kegagalan transport/validasi AI muncul sebagai `502 DS_SERVICE_UNAVAILABLE` (kecuali jalur best-effort — enrichment sentimen dan balasan WhatsApp — yang hanya mencatat log dan terdegradasi diam-diam).

## Silsilah data sintetis — `[DATA_DUMMY]`

| Dataset | Ukuran | Asal | Batasan yang diketahui |
|---|---|---|---|
| Klasifikasi intent | 880 sampel (split 70/15/15) | Sintetis terkalibrasi | Skor in-distribution ≈ 1.0; perlu fine-tuning berkala dengan data nyata |
| Sentimen | 800 sampel (split 70/15/15) | Sintetis + 10 kasus negasi/campuran | Biner saja; drift ulasan nyata diperkirakan terjadi |
| Rekomendasi | 40 profil, 2 kelas | Sintetis DS | Macro-F1 ≈ 0,55 ± 0,20, permutation p = 0,229 — **belum terbukti lebih baik dari tebakan acak**; latih ulang dengan data survei nyata (termasuk anggaran) |
| Forecast okupansi | 36 bulan (2023-12…2026-11) | Sintetis; hanya 12 bulan terakhir berbentuk nyata, 24 bulan sebelumnya mengulang seasonalitas yang sama | Horizon MVP saja (date ≤ 2027-04-30); latih ulang dengan riwayat bulanan nyata |
| Booking hasil seed | 40 baris | Dibangkitkan `src/db/seed.ts` dari okupansi unit nyata (nama `Penghuni Seed …`, kode `KRT-`) | Penghuni sintetis berlabel jelas; ganti dengan catatan nyata saat sistem go-live |
| Dasbor Streamlit | — | Aplikasi DS terpisah di Streamlit Cloud (https://dashboard-kost-rindang.streamlit.app/) di atas dataset DS sendiri | Permukaan demo/storytelling DS, bukan data live PMS — halaman Analytics PMS adalah permukaan data-live |

Data nyata (non-sintetis): katalog kamar (tipe, harga, fasilitas), kode unit fisik, dan snapshot okupansi (40 terisi / 6 kosong per sumber seed) — bersumber dari data master UMKM (Okt–Nov 2026), tanpa data pribadi (PII).
