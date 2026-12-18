# Kos Rindang Tarakan — AI Service

## 1. Permasalahan yang Diselesaikan

Kos Rindang Tarakan mengelola **46 unit kamar** (5 Ekonomi, 26 Deluxe, 15 Exclusive) bagi pekerja kantoran dan penghuni bulanan di Tarakan. Sebelumnya UMKM hanya mengandalkan Google Maps serta balasan manual Admin di WhatsApp, sehingga pertanyaan berulang seputar ketersediaan kamar, tarif, dan spesifikasi fasilitas menyita waktu kerja admin, memperlambat respons, dan menyebabkan hilangnya calon penghuni.

Layanan **FastAPI Gen AI (`ai-service`)** ini menyelesaikan masalah tersebut melalui lima kapabilitas utama yang terintegrasi dengan Backend Express.js:

1. **Intent Router (4 Kelas):** Mengklasifikasikan setiap pesan masuk (Web & WhatsApp) agar pertanyaan kos dijawab oleh RAG, keluhan fasilitas langsung dieskalasi sebagai tiket prioritas ke Panel Admin PMS, dan pertanyaan di luar konteks ditolak sopan tanpa membuang kuota LLM.
2. **Chatbot Hybrid RAG Dual-LLM 24/7:** Menjawab pertanyaan kamar, fasilitas, simulasi biaya/add-ons, dan cara pemesanan mandiri berdasarkan basis pengetahuan terverifikasi di **ChromaDB** + injeksi stok kamar _real-time_ dari PostgreSQL, menggunakan **Agnes AI Official API** dengan _auto-fallback_ ke LLM lokal **qwen3:1.7b** di VM Instabox.
3. **Analisis Sentimen Ulasan Pasca-Sewa (2 Kelas — Khusus Admin):** Mengklasifikasikan ulasan penghuni yang masa sewanya telah **Selesai (`Completed`)** menjadi `Positif` atau `Negatif` untuk analitik internal di Panel Admin PMS **dan Dasbor Bisnis Streamlit** (tidak ditampilkan ke halaman publik). Dasbor Streamlit adalah aplikasi terpisah milik tim DS yang di-host di Streamlit Cloud — bukan bagian dari stack container repo ini.
4. **Rekomendasi Tipe Kamar (Prototipe — Tim Data Science):** Menyarankan tipe kamar `Exclusive` atau `Standar` (Ekonomi/Deluxe) beserta peluangnya berdasarkan profil calon penghuni, menggunakan model Logistic Regression dari tim Data Science.
5. **Prediksi Okupansi Bulanan (Prototipe — Tim Data Science):** Meramal tingkat okupansi total 46 kamar hingga 6 bulan ke depan beserta batas bawah dan atasnya untuk menu Analitik Bisnis di Panel Admin PMS, menggunakan model Holt-Winters dari tim Data Science.

---

## 2. Arsitektur Layanan Gen AI

1. **Alur Chatbot (`POST /api/v1/ai/chat`):**
   - Pesan dari Web Widget diteruskan oleh Express.js (bersama `room_stock_snapshot` real-time dari PostgreSQL). Pesan WhatsApp **Admin** memakai endpoint terpisah `/api/v1/ai/chat/whatsapp` (lihat alur 3) — gateway WhatsApp memakai **WAHA (NOWEB)**, bukan WhatsApp Cloud API, dan hanya melayani Admin (bukan intake pelanggan).
   - Validasi Pydantic menolak input kosong atau hanya berisi simbol (`422 Unprocessable Entity`).
   - `app/preprocessing.py` membersihkan teks, lalu **IndoBERT Intent Router** (`mcqeems/kos-rindang-indobert-intent`, _confidence threshold_ `0.75`) mengarahkan alur:
     - `lainnya_out_of_context` → respons penolakan sopan (`rule_guardrail`).
     - `keluhan_fasilitas` → mengembalikan `escalate_to_admin: true` dan `ticket_payload` berprioritas `HIGH` untuk dicatat ke Panel Admin PMS.
     - `tanya_info_kamar` / `simulasi_dan_pemesanan` → cek _in-memory TTL cache_ (5 menit) → retrieval Top-3 chunk dari **ChromaDB** → _few-shot system prompt_ → **Agnes AI Official API** (_circuit-breaker_ timeout 8 detik) → _auto-fallback_ ke **qwen3:1.7b (GGUF Q4_K_M)** di VM Instabox → pesan _graceful fallback_ jika seluruh LLM tidak merespons.
2. **Alur Sentimen Ulasan (`POST /api/v1/ai/sentiment`):**
   - Validasi Pydantic menolak teks kosong/simbol (`422`) dan menolak pesanan yang belum berstatus `Completed`/`Selesai` (`400`).
   - **TF-IDF + LinearSVC** (19 KB) memprediksi `Positif` / `Negatif` `.
3. **Alur Asisten WhatsApp Admin (`POST /api/v1/ai/chat/whatsapp`):**
   - Khusus nomor WhatsApp Admin. Express.js menerima pesan WhatsApp Admin (gateway **WAHA**, bukan Cloud API) di `/api/v1/webhook/whatsapp`, memverifikasi nomor pengirim adalah Admin, lalu meneruskannya ke endpoint ini dengan snapshot KPI real-time sebagai `information`. Pesan dari nomor non-Admin diabaikan oleh Backend (tidak diteruskan ke `/api/v1/ai/chat`). Verifikasi nomor Admin dilakukan di Express.js.
   - Request: `message` (wajib) dan `information` (opsional, teks/JSON string bebas format maks. 8000 karakter berisi data real-time dari PostgreSQL, mis. response `GET /admin/analytics/kpi` atau `GET /rooms`).
   - Tanpa Intent Router. Retrieval Top-3 dari koleksi ChromaDB terpisah `kos_rindang_admin_kb_v1` (`data/kb_kos_rindang_admin_rag.json`: data tetap kamar dan panduan fitur Panel Admin PMS) → _system prompt_ khusus Admin → Dual-LLM yang sama dengan chatbot.
   - Angka yang selalu berubah (stok, booking, tiket, KPI, prediksi, ulasan, harga add-ons) hanya dijawab dari `information`. Jika tidak tersedia, asisten meminta Admin mengecek Panel Admin di https://kosrindangtarakan.web.id.
4. **Alur Rekomendasi Tipe Kamar (`POST /api/v1/ai/recommend`):**
   - Request berisi 6 profil calon penghuni: `occupation_category`, `gender`, `main_reason`, `desired_extra_facility`, `age`, dan `distance_to_work_km`. Nilai kategori yang tidak dikenal model ditolak (`422`), sehingga form sebaiknya memakai dropdown sesuai daftar di `api-specs/Room Recommendation.yml`.
   - `models/recommendation_logreg_best/model_rekomendasi.joblib` (Pipeline One-Hot + StandardScaler + Logistic Regression) mengembalikan `recommended_type`, `probabilities` kedua kelas, `room_types` (`Standar` → `["Ekonomi", "Deluxe"]`), `warnings` (usia/jarak di luar rentang data latih atau peluang kedua kelas selisih < 0,10), dan `note` prototipe.
   - Harga, stok, dan add-ons tiap tipe kamar ditambahkan Express.js dari PostgreSQL. Hasil ditampilkan sebagai saran beserta peluang, bukan keputusan.
5. **Alur Prediksi Okupansi (`POST /api/v1/ai/forecast`):**
   - Dipanggil Express.js untuk `GET /admin/analytics/forecast`. Body: `months_ahead` (1–6) dan `date` (`YYYY-MM-DD`, mis. `2026-11-01`). Hanya bulan pada `date` yang dipakai, dan ramalan dimulai dari bulan berikutnya.
   - `models/forecast_holtwinters_best/forecast_okupansi.joblib` (Holt-Winters aditif, musiman 12 bulan, tanpa tren) mengembalikan `historical` (12 bulan terakhir data latih), `forecast` (`predicted_occupancy_rate`, `lower_bound`, `upper_bound` dalam persen), dan `warnings`. Rentang dihitung saat _startup_ dengan cara yang sama seperti notebook DS (persentil ke-80 galat uji bergulir).
   - Model hanya meramal Desember 2026 sampai Mei 2027, sehingga `date` yang diterima adalah `2026-11-01` sampai `2027-04-30`. Di luar itu, atau jika `months_ahead` di luar 1–6, endpoint mengembalikan `422`. Jika `months_ahead` melewati Mei 2027, bulan yang tersisa dikembalikan beserta `warnings`.
6. **Dasbor Bisnis Streamlit (Tim Data Science):**
   - URL publik: https://dashboard-kost-rindang.streamlit.app/ (Streamlit Cloud; aplikasi terpisah milik tim DS — source code-nya tidak ada di repo ini maupun stack container).
   - Cakupan (Project Plan fitur 15): KPI okupansi, laporan permintaan bulanan, analitik sentimen ulasan, serta grafik forecasting Holt-Winters (historis vs proyeksi beserta batas kepercayaan) — payload yang sama dengan yang dikonsumsi Panel Admin PMS.
   - Dasbor ini berjalan di atas **dataset DS sendiri** (data latih/sintetis), bukan PostgreSQL PMS. Permukaan data-live untuk Admin adalah halaman Analytics & Reviews di Panel Admin PMS; Streamlit adalah permukaan storytelling/demo Data Science (termasuk artefak demo PIC UMKM pada Project Plan).

---

## 3. Sumber Data, Model, API, dan Library

### Sumber Data & Keterbatasan

- **Data Primer UMKM (`Kost_Rindang.xlsx`, update 18 Nov 2026 & verifikasi lanjutan PIC UMKM):** 46 kamar (3 tipe: Ekonomi Rp750.000, Deluxe Rp1.250.000, Exclusive Rp2.000.000), 24 fasilitas, serta info operasional (alamat, tata tertib, dan tarif _add-ons_) pada `data/kb_kos_rindang_rag.json`. Tanpa data pribadi (PII) maupun rincian keuangan internal UMKM.
- **Dataset Sintetis Terkalibrasi (`[DATA_DUMMY]`):**
  - **Intent (4 kelas):** 880 sampel unik (`train=616`, `val=132`, `test=132`, _stratified split_ 70/15/15) + 15 pertanyaan luar konteks (_0 overlap_).
  - **Sentimen (2 kelas):** 800 sampel ulasan unik (`train=560`, `val=120`, `test=120`, _stratified split_ 70/15/15) + 10 ulasan negasi/campuran (_0 overlap_).
  - **Keterbatasan:** Karena data teks masih bersifat sintetis terkalibrasi (`[DATA_DUMMY]`), skor pada data uji _in-distribution_ cenderung sangat tinggi (`1.0000`). Saat aplikasi menerima percakapan dan ulasan nyata di PostgreSQL, model perlu dilakukan _periodic fine-tuning_ menggunakan data aktual.
  - **Rekomendasi Tipe Kamar (2 kelas, dari tim Data Science):** 40 profil penghuni sintetis. Validasi silang memberi F1 macro sekitar 0,55 ± 0,20, dan uji permutasi menghasilkan p-value 0,229 sehingga skor belum terbukti lebih baik dari tebakan acak. Model ini masih prototipe dan perlu dilatih ulang dengan data survei nyata (termasuk anggaran).
  - **Prediksi Okupansi (dari tim Data Science):** deret 36 bulan sintetis (Desember 2023–November 2026). Hanya 12 bulan terakhir berasal dari file data sintetis, sedangkan 24 bulan sebelumnya dibuat dengan mengulang pola musiman yang sama, sehingga model hanya menemukan kembali pola yang ditanam. Pada uji bergulir horizon 3 bulan, Holt-Winters meleset rata-rata 1,26 poin persen dibanding 1,67 untuk musiman naif; selisihnya belum dapat dianggap nyata. Hanya okupansi total yang diramal, bukan per tipe kamar.

### Model, API, dan Library Utama

- **Base Model NLP:** [indobenchmark/indobert-base-p1](https://huggingface.co/indobenchmark/indobert-base-p1)
- **Model Fine-Tuned (Hugging Face Hub):**
  - Intent 4 Kelas: [`mcqeems/kos-rindang-indobert-intent`](https://huggingface.co/mcqeems/kos-rindang-indobert-intent)
  - Sentimen 2 Kelas: [`mcqeems/kos-rindang-indobert-sentiment`](https://huggingface.co/mcqeems/kos-rindang-indobert-sentiment)
- **Model Rekomendasi Tipe Kamar (lokal):** Logistic Regression (`C=1`, `class_weight="balanced"`) dari tim Data Science di `models/recommendation_logreg_best/`, wajib dibuka dengan `scikit-learn==1.6.1`.
- **Model Prediksi Okupansi (lokal):** Holt-Winters (`statsmodels`) dari tim Data Science di `models/forecast_holtwinters_best/`, wajib dibuka dengan `statsmodels==0.15.0` dan `scipy==1.16.3` (scipy 1.18 gagal membuka file `.joblib`).
- **Model Embedding RAG:** [sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2)
- **LLM Generation:** Agnes AI Official API (`https://apihub.agnes-ai.com/v1`) dan Fallback LLM Lokal `qwen3:1.7b` (GGUF Q4_K_M, `num_ctx=8192`) di VM Instabox Free Plan.
- **Library Python:** `fastapi`, `uvicorn`, `pydantic`, `httpx`, `python-dotenv`, `chromadb`, `sentence-transformers`, `torch`, `transformers`, `safetensors`, `scikit-learn`, `statsmodels`, `scipy`, `imbalanced-learn`, `joblib`, `pandas`, `numpy`, `matplotlib`, `seaborn`.

---

## 4. Preprocessing, Penanganan Imbalance, dan Tuning

- **Preprocessing Teks (`app/preprocessing.py`):** _Lowercasing_, penghapusan URL, normalisasi tanda baca berulang, serta normalisasi 28 slang chat Indonesia (`kmr` → `kamar`, `brp` → `berapa`, `ga`/`gk` → `tidak`, `yg` → `yang`, dll.) dengan tetap mempertahankan angka/kode kamar (`D10`, `E01`).
- **Pemeriksaan & Penanganan Class Imbalance:**
  - Distribusi `train.csv` Intent (616 baris): `tanya_info_kamar` (238), `simulasi_dan_pemesanan` (168), `lainnya_out_of_context` (112), `keluhan_fasilitas` (98).
  - Distribusi `train.csv` Sentimen (560 baris): `Positif` (364 / 65%), `Negatif` (196 / 35%).
  - Penanganan yang diuji: `class_weight="balanced"`, **SMOTE** (diterapkan ketat hanya pada `train` agar tidak terjadi _data leakage_), serta _Inverse-Frequency Weighted CrossEntropyLoss_ pada IndoBERT.
- **Hyperparameter Tuning & Guardrail:** `GridSearchCV` (5-fold Stratified CV untuk `ngram_range`, `min_df`, `C`) + `CalibratedClassifierCV` (sigmoid), _learning rate_ `3e-5` dengan linear warmup (3 epoch) pada IndoBERT, serta penambahan **_confidence threshold_ `0.75`** di `app/intent_router.py` untuk memperketat penolakan pertanyaan di luar konteks.

---

## 5. Perbandingan Model & Pemilihan Model Terbaik

Untuk produksi, **IndoBERT** (dengan _confidence threshold_ `0.75`) dipilih untuk klasifikasi Intent karena unggul telak dalam memahami konteks semantik pertanyaan di luar topik, sedangkan **TF-IDF + LinearSVC (19 KB)** dipilih sebagai model default analisis Sentimen karena mencapai performa setara pada data uji sekaligus menghemat sekitar 700 MB RAM di server.

Detail lengkap tabel metrik perbandingan, grafik evaluasi, dan _confusion matrix_ dapat dilihat pada dokumentasi pelatihan masing-masing model:

- Klasifikasi Intent (4 Kelas): [training/CHAT\_intent\_classification/README.md](training/CHAT_intent_classification/README.md)
- Klasifikasi Sentimen Ulasan (2 Kelas): [training/REVIEW\_sentiment\_clasification/README.md](training/REVIEW_sentiment_clasification/README.md)

---

## 6. Hasil Uji 15 Pertanyaan Out-of-Context

Pada pengujian 15 pertanyaan lintas topik di luar domain kos (_0 overlap_ dengan data latih), IndoBERT raw berhasil menolak 14/15 (93,3%) dan meningkat menjadi **15/15 (100%) ditolak sopan** setelah diterapkan _confidence threshold_ `0.75` pada `IntentRouter` (mengungguli TF-IDF + LinearSVC yang hanya mencapai 9–11/15). Rincian lengkap tiap pertanyaan dan skor prediksinya tersedia pada [training/CHAT\_intent\_classification/reports/ooc\_test\_15\_results.csv](training/CHAT_intent_classification/reports/ooc_test_15_results.csv).

---

## 7. Struktur Folder

- `app/` — Berisi seluruh kode sumber layanan FastAPI untuk routing intent, analisis sentimen, mesin RAG, dan validasi request.
- `data/` — Menyimpan basis pengetahuan terverifikasi Kos Rindang Tarakan yang siap di-ingest ke ChromaDB: `kb_kos_rindang_rag.json` untuk chatbot customer dan `kb_kos_rindang_admin_rag.json` untuk asisten WhatsApp Admin.
- `models/` — Menyimpan bobot model lokal yang ringan (termasuk model rekomendasi tipe kamar dan prediksi okupansi dari tim Data Science), sedangkan bobot IndoBERT diunduh otomatis dari Hugging Face Hub saat _startup_.
- `training/` — Berisi seluruh aset eksperimen, dataset, skrip pelatihan, notebook Colab, dan laporan evaluasi untuk klasifikasi intent maupun sentimen.
- `api-specs/` — Menyimpan koleksi spesifikasi endpoint API siap pakai untuk pengujian menggunakan API client.

---

## 8. Quickstart & Endpoint API

Semua perintah dijalankan dari root proyek (direkomendasikan menggunakan `uv` dengan PyTorch CPU untuk perangkat atau server non-GPU).

### 1. Buat Virtual Environment & Install Dependensi

```bash
uv venv
uv pip install torch==2.15.0 --index-url https://download.pytorch.org/whl/cpu
uv pip install -r requirements.txt
```

### 2. Konfigurasi Environment

```bash
cp .env.example .env
```

Sesuaikan nilai `AGNES_AI_API_KEY`, `INSTABOX_LLM_BASE_URL`, dan `INSTABOX_LLM_API_KEY` di `.env` (`INTENT_MODEL_DIR` secara default mengarah ke `mcqeems/kos-rindang-indobert-intent`).

### 3. Jalankan Layanan FastAPI

```bash
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Opsional: Uji Inference Cepat dari Terminal

```bash
uv run python -m app.intent_router
uv run python -m app.sentiment_analyzer
uv run python -m app.room_recommender
uv run python -m app.occupancy_forecaster
```

### Alternatif: Jalankan dengan Docker (GHCR)

Image publik tersedia di [`ghcr.io/kos-rindang-tarakan/ai-service`](https://github.com/orgs/Kos-Rindang-Tarakan/packages/container/package/ai-service) dan dapat di-_pull_ tanpa login. Image sudah berisi kode, basis pengetahuan, model lokal, model IndoBERT Intent, dan model embedding RAG, sehingga container dapat _startup_ tanpa mengunduh model.

Kebutuhan server: Docker, CPU `x86_64` (`amd64`), ruang disk ±4 GB (ukuran unduhan ±1,4 GB), dan RAM ±1 GB.

#### 1. Pull Image

```bash
docker pull ghcr.io/kos-rindang-tarakan/ai-service:latest
```

#### 2. Siapkan `.env`

Salin `.env.example` dari repo ini ke server sebagai `.env`, lalu isi `AGNES_AI_API_KEY`, `INSTABOX_LLM_BASE_URL`, dan `INSTABOX_LLM_API_KEY`.

- `INTENT_MODEL_DIR` harus bernilai `mcqeems/kos-rindang-indobert-intent` (nilai bawaan `.env.example`) atau dikosongkan. Path lokal seperti `./models/intent_indobert_best` tidak ada di dalam image dan membuat container gagal _startup_.
- Biarkan `SENTIMENT_MODEL=linearsvc`, karena model IndoBERT Sentimen tidak disertakan di image.
- Tulis nilai tanpa tanda kutip (`AGNES_AI_API_KEY=abc123`, bukan `AGNES_AI_API_KEY="abc123"`). Opsi `--env-file` Docker membaca tanda kutip sebagai bagian dari nilai.

#### 3. Jalankan Container

Jika Backend Express.js berjalan langsung di server yang sama:

```bash
docker run -d --name ai-service --env-file .env -p 127.0.0.1:8000:8000 --restart unless-stopped \
  ghcr.io/kos-rindang-tarakan/ai-service:latest
```

Port hanya dibuka untuk `localhost` karena endpoint layanan ini tidak memakai autentikasi dan hanya boleh dipanggil oleh Backend Express.js. Express.js memanggilnya di `http://localhost:8000`.

Jika Backend Express.js juga berjalan sebagai container, hubungkan keduanya ke satu Docker network tanpa membuka port:

```bash
docker network create kos-rindang
docker run -d --name ai-service --network kos-rindang --env-file .env --restart unless-stopped \
  ghcr.io/kos-rindang-tarakan/ai-service:latest
```

Jalankan container Express.js dengan `--network kos-rindang`, lalu panggil layanan ini di `http://ai-service:8000`.

#### 4. Cek Status

Container membutuhkan ±30 detik untuk memuat model. Status `(healthy)` pada `docker ps` menandakan layanan siap menerima request.

```bash
docker ps --filter name=ai-service            # STATUS: Up ... (healthy)
docker logs -f ai-service                     # log startup dan request
curl http://localhost:8000/api/v1/ai/health   # hanya jika port dibuka ke localhost
```

Swagger UI tersedia di `http://localhost:8000/docs`.

#### Update dan Rollback

```bash
docker pull ghcr.io/kos-rindang-tarakan/ai-service:latest
docker rm -f ai-service
# lalu jalankan ulang perintah docker run pada langkah 3
```

Setiap build juga diberi tag `sha-<commit>`, misalnya `ghcr.io/kos-rindang-tarakan/ai-service:sha-45d473d`. Pakai tag tersebut pada `docker run` untuk kembali ke versi tertentu.

#### Build Otomatis

Image dibangun ulang oleh GitHub Actions (`.github/workflows/docker-publish.yml`) setiap push ke `main` yang mengubah `app/`, `data/`, `models/`, `requirements.txt`, `Dockerfile`, atau `.dockerignore`. Push yang hanya mengubah README, `api-specs/`, atau `training/` tidak memicu build. ChromaDB dibuat ulang dari `data/*.json` setiap kali container dibuat, sehingga perubahan basis pengetahuan ikut terbawa saat image di-update tanpa perlu volume.

Untuk build ulang tanpa cache, misalnya setelah bobot IndoBERT baru diunggah ke Hugging Face, jalankan _Actions → Docker Image → Run workflow_.

### Daftar & Pengujian Endpoint

Untuk melihat daftar lengkap sekaligus menguji seluruh endpoint API, cukup impor koleksi pada folder `api-specs/` ke API client seperti **Bruno**, **Postman**, atau tools sejenisnya, atau akses dokumentasi interaktif Swagger UI di `http://localhost:8000/docs` saat server berjalan.
