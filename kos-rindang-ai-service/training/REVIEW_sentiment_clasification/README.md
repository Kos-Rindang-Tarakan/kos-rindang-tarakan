# Klasifikasi Sentimen Ulasan Pasca-Sewa (2 Kelas) — Panduan Training & Laporan Evaluasi

**Proyek:** Kos Rindang Tarakan — Kanal Informasi & Pemesanan Mandiri (Tim A26-CS003)  
**Role:** Next-Gen AI Engineer (Mustaqim Nawahhudi Ma'Arif)  
**Cakupan Project Plan:** Fitur 12 (Analisis Sentimen Ulasan untuk Dasbor Admin & Streamlit DS)  
**Dipakai oleh:** `app/sentiment_analyzer.py` (endpoint `POST /api/v1/ai/sentiment`, admin only)

Model ini mengklasifikasikan ulasan penghuni setelah masa sewa menjadi `Negatif` (`label_id=0`) atau `Positif` (`label_id=1`).

---

## 1. Isi Folder

| Path | Keterangan |
| :--- | :--- |
| `generate_sentiment_dataset.py` | Generator dataset sintetis `[DATA_DUMMY]` (stratified split 70/15/15 + `sentiment_edge_cases_10.csv`). |
| `train_sentiment_and_evaluate.py` | Melatih & membandingkan 4 model, menyimpan model ke `models/`, dan menulis laporan ke `reports/`. |
| `Train_Sentiment_Kos_Rindang_Colab.ipynb` | Notebook Google Colab (berisi output dari run terakhir di T4). |
| `review_sentiment_classification.zip` | Paket upload untuk Colab (berisi `app/`, `training/`, dataset, dan notebook). |
| `data/sentiment/` | `train.csv` (560), `val.csv` (120), `test.csv` (120), `sentiment_edge_cases_10.csv` (10), `sentiment_dataset_full.csv` (800), `label_mapping.json`. |
| `reports/` | `sentiment_evaluation_summary.json`, `sentiment_edge_cases_results.csv`, `sentiment_comparison_f1.png`, `sentiment_confusion_matrices.png`. |
| `requirements.txt` | Dependensi training (terpisah dari `requirements.txt` API di root proyek). |

Output model ditulis ke folder `models/` di **root proyek**:

| Model | Lokasi |
| :--- | :--- |
| TF-IDF + LinearSVC (Class Weight + Tuned) | `models/sentiment_tfidf_linearsvc_best/sentiment_tfidf_linearsvc.joblib` |
| IndoBERT | `models/sentiment_indobert_best/` |

---

## 2. Cara Training

### Opsi A — Google Colab (direkomendasikan, GPU gratis)

1. Buka [Google Colab](https://colab.research.google.com) lalu ubah runtime ke **T4 GPU** (`Runtime -> Change runtime type -> T4 GPU`).
2. Upload `Train_Sentiment_Kos_Rindang_Colab.ipynb` dari folder ini.
3. Jalankan Cell 1, lalu upload `review_sentiment_classification.zip` saat diminta. Nama file boleh berbeda dari yang tertulis di notebook, karena Cell 1 memakai nama file yang di-upload. Isi zip diekstrak ke folder `kos_rindang_sentiment_addon/`.
4. Klik `Runtime -> Run all`. Training IndoBERT di T4 memakan waktu sekitar 30–60 detik.
5. Ambil hasilnya:
   - Cell 6 mengunduh `sentiment_results_lightweight.zip` (model LinearSVC + laporan) ke komputer.
   - Cell 7 me-*mount* Google Drive dan menyalin `models/sentiment_indobert_best` serta `training/reports` ke `MyDrive/Kos_Rindang_A26_CS003/`. Cell ini tidak dikomentari, jadi `Run all` akan meminta izin akses Drive.
6. Letakkan hasilnya di proyek:

   | Hasil di Colab (`kos_rindang_sentiment_addon/`) | Tujuan di proyek |
   | :--- | :--- |
   | `models/sentiment_indobert_best/` | `models/sentiment_indobert_best/` |
   | `models/sentiment_tfidf_linearsvc_best/` | `models/sentiment_tfidf_linearsvc_best/` |
   | `training/reports/*` | `training/REVIEW_sentiment_clasification/reports/` |

### Opsi B — Lokal / VPS / platform lain (Kaggle, Lightning AI, dsb.)

Semua perintah dijalankan dari **root proyek**, karena skrip training mengimpor `app.preprocessing` agar preprocessing saat training dan inference identik.

```bash
pip install -r training/REVIEW_sentiment_clasification/requirements.txt

# (Opsional) Regenerasi dataset sintetis ke training/REVIEW_sentiment_clasification/data/sentiment/
python3 training/REVIEW_sentiment_clasification/generate_sentiment_dataset.py --seed 42

# Latih & evaluasi 4 model -> models/sentiment_* dan training/REVIEW_sentiment_clasification/reports/
python3 -m training.REVIEW_sentiment_clasification.train_sentiment_and_evaluate
```

Di platform notebook lain (mis. Kaggle), upload seluruh folder proyek (tanpa `.venv` dan `chroma_db`) atau clone repositori, aktifkan GPU, lalu jalankan perintah di atas dari root proyek dengan prefix `!`. Tanpa GPU, training IndoBERT tetap berjalan di CPU tetapi jauh lebih lama.

Opsi generator dataset:

| Argumen | Default | Keterangan |
| :--- | :--- | :--- |
| `--out-dir` | `training/REVIEW_sentiment_clasification/data/sentiment` | Folder output CSV & JSON. |
| `--seed` | `42` | Seed untuk reprodusibilitas (seed 42 menghasilkan data yang identik dengan isi `data/sentiment/`). |
| `--balanced` | nonaktif | Distribusi seimbang 400/400 (default 520 Positif / 280 Negatif). |

---

## 3. Kondisi & Kriteria Eksperimen

**Dataset:** 800 ulasan sintetis `[DATA_DUMMY]` berbahasa Indonesia, terkalibrasi data primer Kos Rindang Tarakan (tipe kamar Ekonomi/Deluxe/Exclusive dan 24 fasilitas). Distribusi sengaja sedikit imbalanced: Positif 520 (65%), Negatif 280 (35%). Stratified split 70/15/15 (`train=560`, `val=120`, `test=120`), ditambah `sentiment_edge_cases_10.csv` berisi 10 ulasan sulit yang tidak tumpang-tindih dengan split lain:

- **Negasi**, misalnya *"tidak kotor sama sekali"* dan *"tidak pernah mengecewakan"* yang bermakna positif.
- **Sentimen campuran**, misalnya pujian di awal kalimat lalu keluhan berat di akhir.

**Preprocessing:** `app/preprocessing.py` (sama dengan model intent).

**Model yang dibandingkan:**

| # | Model | Konfigurasi |
| :---: | :--- | :--- |
| 1 | TF-IDF + LinearSVC (Baseline) | Unigram, parameter default |
| 2 | TF-IDF + LinearSVC (Class Weight + Tuned) | `class_weight="balanced"`, GridSearchCV 5-fold (`ngram_range`, `min_df`, `C`), Sigmoid Calibration agar ada confidence score |
| 3 | TF-IDF + LinearSVC (SMOTE + Tuned) | SMOTE di dalam pipeline (hanya data train), GridSearchCV 5-fold (`ngram_range`, `C`) |
| 4 | IndoBERT `indobenchmark/indobert-base-p1` | Inverse-frequency weighted CrossEntropyLoss, 3 epoch, `lr=3e-5`, `batch_size=16`, `max_len=96`, checkpoint terbaik dipilih dari Val Macro F1 |

**Kriteria pemilihan model (berurutan):**

1. **Test Macro F1** pada `test.csv`, karena kelas tidak seimbang.
2. **Akurasi 10 edge-case**, yaitu ukuran kemampuan memahami negasi dan sentimen campuran.
3. **Latensi inferensi** per ulasan dan **ukuran model** (RAM VPS yang juga menjalankan IndoBERT intent).

**Seed:** 42 untuk Python, NumPy, PyTorch (termasuk CUDA), split dataset, dan GridSearchCV.

---

## 4. Hasil Evaluasi

Sumber angka: `reports/sentiment_evaluation_summary.json` dan `reports/sentiment_edge_cases_results.csv` (run Colab T4). Latensi diukur di perangkat training, sehingga di CPU VPS IndoBERT akan lebih lambat.

| Model | Val Macro F1 | Test Macro F1 (120) | Test Accuracy | Uji 10 Edge-Case | Waktu Training | Latensi (ms/ulasan) | Ukuran Model |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| TF-IDF + LinearSVC (Baseline) | 1.0000 | 1.0000 | 1.0000 | 9/10 (90%) | 0,03 s | 0,737 | tidak disimpan |
| **TF-IDF + LinearSVC (Class Weight + Tuned)** | 1.0000 | 1.0000 | 1.0000 | 8/10 (80%) | 4,33 s | 4,406 | **0,019 MB** |
| TF-IDF + LinearSVC (SMOTE + Tuned) | 1.0000 | 1.0000 | 1.0000 | 9/10 (90%) | 1,33 s | 0,891 | tidak disimpan |
| **IndoBERT (`indobert-base-p1`)** | 1.0000 | 1.0000 | 1.0000 | 9/10 (90%) | 32,81 s | 9,49 | **475,41 MB** |

Parameter terbaik GridSearchCV: Class Weight `C=0.25, min_df=1, ngram_range=(1,1)`; SMOTE `C=0.5, ngram_range=(1,1)`.

Confusion matrix test set sama untuk keempat model: 42 Negatif dan 78 Positif, semuanya benar.

Riwayat training IndoBERT: train loss 0,1830 → 0,0003 → 0,0002, dengan Val Macro F1 = 1.0000 di setiap epoch.

### Visualisasi

**Perbandingan Test Macro F1 dan akurasi 10 edge-case** (`reports/sentiment_comparison_f1.png`)

![Perbandingan Test Macro F1 dan akurasi 10 uji edge-case untuk keempat model sentimen](reports/sentiment_comparison_f1.png)

Batang biru adalah Test Macro F1 pada 120 sampel `test.csv`, dan batang hijau adalah akurasi 10 ulasan edge-case (negasi dan sentimen campuran). Semua model mendapat 1.000 di test set. Di uji edge-case, LinearSVC Class Weight mendapat 0.800, sedangkan tiga model lainnya 0.900.

**Confusion matrix test set** (`reports/sentiment_confusion_matrices.png`)

![Confusion matrix test set untuk TF-IDF + LinearSVC (Class Weight + Tuned) dan IndoBERT](reports/sentiment_confusion_matrices.png)

Grafik ini memuat dua model yang disimpan ke `models/`. Keduanya mengklasifikasikan seluruh 120 sampel dengan benar: 42 `Negatif` dan 78 `Positif`, tanpa salah prediksi.

### Hasil 10 Ulasan Edge-Case

Hanya dua model yang disimpan yang dicatat per kasus.

| ID | Ulasan | Label | LinearSVC CW (Conf) | IndoBERT (Conf) |
| :--- | :--- | :---: | :--- | :--- |
| EDGE_01 | Lokasi memang dekat kantor dan admin ramah, tapi AC kamar bocor terus dan WiFi mati total seminggu bikin tidak betah. | Negatif | `Positif` (0.5362) | Benar (0.5915) |
| EDGE_02 | Kamarnya tidak kotor sama sekali, tidak berisik, dan tidak pernah ada masalah air selama saya tinggal di sini. | Positif | Benar (0.7915) | `Negatif` (0.9844) |
| EDGE_03 | Awalnya terlihat bagus di foto, namun kenyataannya air sering mati dan kamar mandi kurang terawat. | Negatif | Benar (0.8485) | Benar (0.9994) |
| EDGE_04 | Meski sempat khawatir soal parkiran, ternyata parkiran aman ada CCTV 24 jam dan kamarnya sangat nyaman. | Positif | Benar (0.8209) | Benar (0.6442) |
| EDGE_05 | Bukan bermaksud menjelekkan, tapi kipas angin rusak dan dapur umum jorok membuat saya kecewa. | Negatif | Benar (0.7764) | Benar (0.9994) |
| EDGE_06 | Harga Rp1,25 juta untuk Deluxe tidak terasa mahal karena AC dingin, WiFi ngebut, dan WC dalam bersih. | Positif | Benar (0.7670) | Benar (0.9997) |
| EDGE_07 | Tidak direkomendasikan untuk WFH karena jaringan WiFi sangat lambat dan sering terputus. | Negatif | `Positif` (0.6647) | Benar (0.9984) |
| EDGE_08 | Tidak ada keluhan berarti selama 6 bulan, lingkungan asri dan sangat cocok untuk istirahat sepulang kerja. | Positif | Benar (0.9547) | Benar (0.9997) |
| EDGE_09 | Sayang sekali fasilitas Smart TV dan kulkas di kamar Exclusive kurang terawat padahal sewanya paling mahal. | Negatif | Benar (0.5886) | Benar (0.9990) |
| EDGE_10 | Pelayanan admin tidak pernah mengecewakan, setiap ada kendala kecil langsung ditangani dengan cepat. | Positif | Benar (0.9482) | Benar (0.9994) |

---

## 5. Kesimpulan & Rekomendasi

**Model default: TF-IDF + LinearSVC (Class Weight + Tuned), dengan IndoBERT sebagai opsi.** `SentimentAnalyzer` (`app/sentiment_analyzer.py`) juga memakai `model="linearsvc"` sebagai default (`SENTIMENT_MODEL=linearsvc`).

- Keempat model mencapai Test Macro F1 = 1.0000, dan selisih di uji edge-case kecil (8/10 vs 9/10). Pada skala ini, satu ulasan sudah mengubah akurasi 10 poin, sehingga data yang ada belum cukup untuk menyatakan IndoBERT lebih baik.
- Biaya IndoBERT jauh lebih besar: 475 MB dan sekitar 2× lebih lambat dari LinearSVC CW. Sentimen hanya dipakai untuk dasbor admin, bukan chat real-time, dan VPS sudah menjalankan IndoBERT intent (sekitar 600–800 MB RAM). Karena itu, model 0,019 MB lebih masuk akal sebagai default.
- **Pola kesalahan berbeda:** LinearSVC salah pada ulasan campuran yang diawali pujian (EDGE_01) dan negasi di awal kalimat (EDGE_07). IndoBERT salah dengan confidence tinggi (0.9844) pada ulasan positif yang berisi banyak kata negatif yang dinegasikan (EDGE_02). Untuk kasus seperti ini, LinearSVC lebih aman karena confidence-nya rendah dan bisa ditandai untuk ditinjau admin.
- SMOTE dan Baseline sama-sama 9/10 tetapi tidak disimpan, karena tidak menghasilkan confidence score.

---

## 6. Catatan Deployment & Limitasi

- **Data sintetis:** Skor F1 = 1.0000 dipengaruhi oleh pola data `[DATA_DUMMY]` yang terstruktur. Saat ulasan nyata mulai terkumpul, latih ulang dengan ulasan asli yang sudah dilabeli dan perbanyak kasus negasi/campuran.
- **Uji edge-case kecil:** 10 sampel hanya indikasi awal, belum dasar pemilihan model yang kuat.
- **Bobot model tidak masuk git:** `models/**/model.safetensors` (±475 MB) di-*ignore*. Simpan di Google Drive atau storage lain, lalu salin ke `models/sentiment_indobert_best/` bila dibutuhkan.
