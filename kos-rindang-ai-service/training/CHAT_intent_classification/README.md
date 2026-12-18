# Klasifikasi Intent Chat (4 Kelas) — Panduan Training & Laporan Evaluasi

**Proyek:** Kos Rindang Tarakan — Kanal Informasi & Pemesanan Mandiri (Tim A26-CS003)  
**Role:** Next-Gen AI Engineer (Mustaqim Nawahhudi Ma'Arif)  
**Cakupan Project Plan:** Fitur 6 (Main Quest Wajib), Fitur 11 (Side Quest), & Router untuk Fitur 7/10/13  
**Dipakai oleh:** `app/intent_router.py` (endpoint `POST /api/v1/ai/chat`)

Model ini mengklasifikasikan pesan chat ke 4 intent, lalu FastAPI memetakan intent ke aksi:

| Intent | `label_id` | Aksi di FastAPI |
| :--- | :---: | :--- |
| `tanya_info_kamar` | 0 | `rag_reply` (ChromaDB + LLM) |
| `simulasi_dan_pemesanan` | 1 | `rag_reply` (ChromaDB + LLM) |
| `keluhan_fasilitas` | 2 | `escalate_ticket` (tiket prioritas ke Panel Admin) |
| `lainnya_out_of_context` | 3 | `reject_ooc` (tolak sopan, tanpa memanggil LLM) |

---

## 1. Isi Folder

| Path | Keterangan |
| :--- | :--- |
| `generate_intent_dataset.py` | Generator dataset sintetis `[DATA_DUMMY]` (stratified split 70/15/15 + `ooc_test_15.csv`). |
| `train_and_evaluate.py` | Melatih & membandingkan 4 model, menyimpan model terbaik ke `models/`, dan menulis laporan ke `reports/`. |
| `Train_Intent_Kos_Rindang_Colab.ipynb` | Notebook Google Colab. |
| `chat_intent_classification_kit.zip` | Paket upload untuk Colab (berisi notebook, dataset, dan skrip versi mandiri). |
| `data/intent/` | `train.csv` (616), `val.csv` (132), `test.csv` (132), `ooc_test_15.csv` (15), `intent_dataset_full.csv` (880), `label_mapping.json`. |
| `reports/` | `evaluation_summary.json`, `ooc_test_15_results.csv`, `model_comparison_f1.png`, `confusion_matrices.png`. |
| `requirements.txt` | Dependensi training (terpisah dari `requirements.txt` API di root proyek). |

Output model ditulis ke folder `models/` di **root proyek**, yang dibaca langsung oleh FastAPI:

| Model | Lokasi |
| :--- | :--- |
| IndoBERT (model utama) | `models/intent_indobert_best/` |
| TF-IDF + LinearSVC (Class Weight + Tuned, opsi hemat RAM) | `models/intent_tfidf_linearsvc_best/intent_tfidf_linearsvc.joblib` |

---

## 2. Cara Training

### Opsi A — Google Colab (direkomendasikan, GPU gratis)

1. Buka [Google Colab](https://colab.research.google.com) lalu ubah runtime ke **T4 GPU** (`Runtime -> Change runtime type -> T4 GPU`).
2. Upload notebook. Gunakan notebook yang ada **di dalam** `chat_intent_classification_kit.zip` (`kos_rindang_colab_kit/Train_Intent_Kos_Rindang_Colab.ipynb`), karena path di notebook tersebut sesuai dengan struktur isi zip.
3. Jalankan Cell 1, lalu upload `chat_intent_classification_kit.zip` saat diminta. Cell ini akan mengekstrak zip dan masuk ke folder `kos_rindang_colab_kit/`.
4. Klik `Runtime -> Run all`. Training IndoBERT di T4 memakan waktu sekitar 25–60 detik.
5. Unduh hasilnya (atau salin ke Google Drive lewat Cell 6), lalu letakkan di proyek:

   | Hasil di Colab (`kos_rindang_colab_kit/`) | Tujuan di proyek |
   | :--- | :--- |
   | `models/indobert_best/` | `models/intent_indobert_best/` |
   | `models/tfidf_linearsvc_best/intent_tfidf_linearsvc.joblib` | `models/intent_tfidf_linearsvc_best/intent_tfidf_linearsvc.joblib` |
   | `reports/*` | `training/CHAT_intent_classification/reports/` |

   Perhatikan bahwa nama folder model di dalam zip masih memakai nama lama (`indobert_best`, `tfidf_linearsvc_best`), jadi perlu di-*rename* saat disalin.

### Opsi B — Lokal / VPS / platform lain (Kaggle, Lightning AI, dsb.)

Semua perintah dijalankan dari **root proyek**, karena skrip training mengimpor `app.preprocessing` agar preprocessing saat training dan inference identik.

```bash
pip install -r training/CHAT_intent_classification/requirements.txt

# (Opsional) Regenerasi dataset sintetis ke training/CHAT_intent_classification/data/intent/
python3 training/CHAT_intent_classification/generate_intent_dataset.py --seed 42

# Latih & evaluasi 4 model -> models/intent_* dan training/CHAT_intent_classification/reports/
python3 -m training.CHAT_intent_classification.train_and_evaluate

# Uji inference model hasil training
python3 -m app.intent_router
```

Di platform notebook lain (mis. Kaggle), upload seluruh folder proyek (tanpa `.venv` dan `chroma_db`) atau clone repositori, aktifkan GPU, lalu jalankan perintah di atas dari root proyek dengan prefix `!`. Tanpa GPU, training IndoBERT tetap berjalan di CPU tetapi jauh lebih lama.

Opsi generator dataset:

| Argumen | Default | Keterangan |
| :--- | :--- | :--- |
| `--out-dir` | `training/CHAT_intent_classification/data/intent` | Folder output CSV & JSON. |
| `--seed` | `42` | Seed untuk reprodusibilitas (seed 42 menghasilkan data yang identik dengan isi `data/intent/`). |
| `--balanced` | nonaktif | Distribusi kelas seimbang (default sedikit imbalanced agar penanganan imbalance teruji). |

---

## 3. Kondisi & Kriteria Eksperimen

**Dataset:** 880 sampel sintetis `[DATA_DUMMY]` terkalibrasi data primer `Kost_Rindang.xlsx` (update 2026-11-18). Distribusi: `tanya_info_kamar` 340, `simulasi_dan_pemesanan` 240, `lainnya_out_of_context` 160, `keluhan_fasilitas` 140. Stratified split 70/15/15 (`train=616`, `val=132`, `test=132`), ditambah `ooc_test_15.csv` berisi 15 pertanyaan luar konteks yang tidak tumpang-tindih dengan split lain.

**Preprocessing:** `app/preprocessing.py` (lowercase, hapus URL & simbol, rapikan tanda baca berulang, normalisasi slang seperti `kmr -> kamar`, `brp -> berapa`).

**Model yang dibandingkan:**

| # | Model | Konfigurasi |
| :---: | :--- | :--- |
| 1 | TF-IDF + LinearSVC (Baseline) | Unigram, `max_features=3000`, `C=1.0` |
| 2 | TF-IDF + LinearSVC (Class Weight + Tuned) | `class_weight="balanced"`, GridSearchCV 5-fold (`ngram_range`, `min_df`, `C`), Sigmoid Calibration agar ada confidence score |
| 3 | TF-IDF + LinearSVC (SMOTE + Tuned) | SMOTE di dalam pipeline (hanya data train), GridSearchCV 5-fold (`ngram_range`, `C`) |
| 4 | IndoBERT `indobenchmark/indobert-base-p1` | Inverse-frequency weighted CrossEntropyLoss, 3 epoch, `lr=3e-5`, `batch_size=16`, `max_len=64`, checkpoint terbaik dipilih dari Val Macro F1 |

**Kriteria pemilihan model (berurutan):**

1. **Test Macro F1** pada `test.csv`, karena kelas tidak seimbang.
2. **Akurasi 15 tes Out-of-Context**, yaitu ukuran generalisasi utama. Salah klasifikasi OOC berarti pertanyaan di luar topik ikut membebani kuota Agnes AI API / LLM Instabox.
3. **Latensi inferensi** per pesan dan **ukuran model** (RAM VPS).

**Seed:** 42 untuk Python, NumPy, PyTorch, split dataset, dan GridSearchCV.

---

## 4. Hasil Evaluasi

Sumber angka: `reports/evaluation_summary.json` dan `reports/ooc_test_15_results.csv` (run Colab T4). Latensi diukur di perangkat training, sehingga di CPU VPS IndoBERT akan lebih lambat.

| Model | Val Macro F1 | Test Macro F1 (132) | Test Accuracy | Uji 15 OOC | Waktu Training | Latensi (ms/pesan) | Ukuran Model |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| TF-IDF + LinearSVC (Baseline) | 1.0000 | 1.0000 | 1.0000 | 10/15 (66,67%) | 0,06 s | 1,808 | tidak disimpan |
| TF-IDF + LinearSVC (Class Weight + Tuned) | 1.0000 | 1.0000 | 1.0000 | 9/15 (60,00%) | 6,08 s | 9,068 | 0,092 MB |
| TF-IDF + LinearSVC (SMOTE + Tuned) | 1.0000 | 1.0000 | 1.0000 | 11/15 (73,33%) | 2,36 s | 0,820 | tidak disimpan |
| **IndoBERT (`indobert-base-p1`)** | **1.0000** | **1.0000** | **1.0000** | **14/15 (93,33%)** | 25,44 s | 11,46 | 475,42 MB |

Parameter terbaik GridSearchCV: Class Weight `C=0.25, min_df=1, ngram_range=(1,1)`; SMOTE `C=0.5, ngram_range=(1,1)`.

Riwayat training IndoBERT: train loss 0,5956 → 0,0055 → 0,0027, dengan Val Macro F1 = 1.0000 di setiap epoch.

### Visualisasi

**Perbandingan Test Macro F1 dan akurasi 15 tes OOC** (`reports/model_comparison_f1.png`)

![Perbandingan Test Macro F1 dan akurasi 15 tes Out-of-Context untuk keempat model intent](reports/model_comparison_f1.png)

Batang biru adalah Test Macro F1 pada 132 sampel `test.csv`, dan batang oranye adalah akurasi 15 tes OOC. Semua model mendapat 1.000 di test set, jadi perbedaannya hanya terlihat di uji OOC: 0.600 sampai 0.733 untuk varian LinearSVC, dan 0.933 untuk IndoBERT.

**Confusion matrix test set** (`reports/confusion_matrices.png`)

![Confusion matrix test set untuk TF-IDF + LinearSVC (Class Weight + Tuned) dan IndoBERT](reports/confusion_matrices.png)

Grafik ini memuat dua model yang disimpan ke `models/`. Keduanya mengklasifikasikan seluruh 132 sampel dengan benar: `info_kamar` 51, `simulasi_pesan` 36, `keluhan` 21, dan `out_of_ctx` 24. Tidak ada nilai di luar diagonal.

### Hasil 15 Pertanyaan Out-of-Context

| ID | Topik | Pertanyaan Uji | LinearSVC CW (Conf) | IndoBERT (Conf) |
| :--- | :--- | :--- | :--- | :--- |
| OOC_01 | Resep | Bagaimana resep cara membuat nasi goreng kampung yang enak dan pedas? | Benar (0.9244) | Benar (0.9907) |
| OOC_02 | Politik | Siapa presiden Indonesia saat ini dan bagaimana hasil pemilu terakhir? | Benar (0.8948) | Benar (0.9908) |
| OOC_03 | Kripto | Apakah sekarang waktu yang tepat untuk beli Bitcoin atau Ethereum? | `tanya_info_kamar` (0.9006) | Benar (0.9457) |
| OOC_04 | Coding | Tolong buatkan kode Python untuk sorting array menggunakan algoritma quicksort. | Benar (0.8835) | Benar (0.9804) |
| OOC_05 | Kesehatan | Obat apa yang paling ampuh untuk menyembuhkan sakit gigi berlubang? | Benar (0.6199) | Benar (0.9889) |
| OOC_06 | Olahraga | Kapan jadwal pertandingan timnas Indonesia di kualifikasi Piala Dunia? | `keluhan_fasilitas` (0.3572) | Benar (0.9915) |
| OOC_07 | Film | Rekomendasi film action terbaik di Netflix tahun ini dong. | Benar (0.9144) | Benar (0.9902) |
| OOC_08 | Matematika | Berapa hasil integral dari 3x kuadrat ditambah 2x terhadap dx? | `simulasi_dan_pemesanan` (0.5333) | Benar (0.8623) |
| OOC_09 | Cuaca Luar | Bagaimana prakiraan cuaca besok di Jakarta Selatan dan Bandung? | Benar (0.5440) | Benar (0.9916) |
| OOC_10 | Saham | Analisis prospek saham BBCA dan TLKM untuk investasi jangka panjang. | Benar (0.7586) | Benar (0.9900) |
| OOC_11 | Sejarah | Ceritakan secara singkat penyebab pecahnya Perang Dunia Kedua. | Benar (0.9324) | Benar (0.9886) |
| OOC_12 | Game | Build item terbaik untuk hero Chou di Mobile Legends season sekarang apa? | `tanya_info_kamar` (0.4798) | Benar (0.9858) |
| OOC_13 | Otomotif | Lebih irit mana antara Honda Vario 160 dan Yamaha NMAX untuk harian? | `tanya_info_kamar` (0.9132) | `tanya_info_kamar` (0.7027) |
| OOC_14 | Curhat | Gimana caranya move on dari mantan yang sudah menikah? | Benar (0.4115) | Benar (0.9742) |
| OOC_15 | Terjemahan | Terjemahkan kalimat 'saya sedang rapat dengan klien' ke bahasa Jepang. | `simulasi_dan_pemesanan` (0.4780) | Benar (0.9810) |

"Benar" berarti diprediksi `lainnya_out_of_context`.

---

## 5. Kesimpulan & Rekomendasi

**Model utama: IndoBERT (`models/intent_indobert_best/`).**

- Keempat model mencapai Test Macro F1 = 1.0000 pada `test.csv`, sehingga pembeda yang berarti adalah uji OOC. IndoBERT benar 14/15, sedangkan varian TF-IDF + LinearSVC hanya 9–11/15.
- TF-IDF + LinearSVC gagal pada pertanyaan yang kata kuncinya (Bitcoin, integral, Vario, Chou) tidak ada di vocabulary, sementara kata umumnya (*apakah, berapa, lebih, mana*) sering muncul di kelas `tanya_info_kamar` dan `simulasi_dan_pemesanan`. IndoBERT memahami makna kalimat secara keseluruhan berkat pre-training bahasa Indonesia.
- Satu-satunya kesalahan IndoBERT (OOC_13, confidence 0.7027) tetap ditolak di produksi. `IntentRouter` memakai `confidence_threshold=0.75`, sehingga intent selain `lainnya_out_of_context` dengan confidence di bawah 0.75 dialihkan ke `reject_ooc`. Dengan aturan ini, ke-15 pertanyaan OOC ditolak.
- SMOTE menaikkan akurasi OOC LinearSVC dari 10/15 ke 11/15, tetapi model ini tidak disimpan karena tidak menghasilkan confidence score yang dibutuhkan threshold di FastAPI.

**Opsi hemat RAM:** `INTENT_MODEL=linearsvc` memakai `models/intent_tfidf_linearsvc_best/` (0,092 MB), dengan akurasi OOC lebih rendah (9/15 sebelum threshold).

---

## 6. Catatan Deployment & Limitasi

- **Data sintetis:** Skor F1 = 1.0000 dipengaruhi oleh pola data `[DATA_DUMMY]` yang terstruktur. Saat chat nyata mulai masuk ke PostgreSQL, lakukan fine-tuning berkala dengan log chat asli yang sudah dilabeli.
- **Uji OOC kecil:** 15 sampel hanya indikasi awal. Satu kesalahan mengubah akurasi sebesar 6,67 poin.
- **RAM VPS:** IndoBERT membutuhkan sekitar 600–800 MB RAM saat runtime di FastAPI.
- **Bobot model tidak masuk git:** `models/**/model.safetensors` (±475 MB) di-*ignore*. Simpan di Google Drive atau storage lain, lalu salin ke `models/intent_indobert_best/` sebelum menjalankan API.
