# Panduan Pengguna — Kos Rindang Tarakan

Panduan operasional untuk dua audiens platform. (Developer: lihat `README.md` root dan README per repo.)

---

# Bagian I — Panduan Customer

## Mencari dan membandingkan kamar

1. Buka halaman **Kamar** (`/kamar`) — setiap tipe menampilkan harga bulanan, fasilitas, foto, dan **unit tersedia real-time**.
2. Gunakan filter (tipe, anggaran, prioritas fasilitas, ketersediaan stok), buka modal detail kamar untuk melihat galeri dan **daftar kode unit kosong** (mis. `D25`, `D26`).
3. Pilih 2–3 tipe lalu ketuk **Bandingkan** untuk matriks fitur berdampingan.
4. Belum yakin? Halaman **Rekomendasi AI** (`/rekomendasi`) menanyakan enam pertanyaan (kategori pekerjaan, jenis kelamin, alasan utama, fasilitas tambahan incaran, usia, jarak ke tempat kerja) dan memberi peringkat tipe kamar beserta Match Score. Perlakukan sebagai saran, bukan jaminan — modelnya masih prototipe yang dilatih data sintetis.

## Mengestimasi anggaran

1. Buka **Kalkulator** (`/kalkulator`), pilih tipe kamar dan durasi (1–24 bulan).
2. Tambahkan add-on bulanan (dihitung per bulan) dan add-on harian (hari estimasi × jumlah, mis. extra bed).
3. Rinciannya menampilkan sewa kamar + setiap baris add-on secara transparan. Perhitungan yang sama berjalan di server saat Anda benar-benar booking — angkanya akan cocok.

## Booking kamar (soft-hold)

1. Dari kartu/detail kamar, pilih **Pesan Kamar** dan pilih **kode unit kosong tertentu** dari daftar.
2. Isi nama, nomor WhatsApp, pekerjaan, tanggal check-in (hari ini atau setelahnya, WITA), dan durasi; sesuaikan add-on bila perlu.
3. Submit → Anda mendapatkan **kode booking** (`KRT-…`), unit Anda ditahan **24 jam**, dan tautan konfirmasi WhatsApp 1-tap terbuka — kirimkan agar admin dapat memverifikasi DP Anda dalam jendela hold.
4. Jika hold kedaluwarsa sebelum konfirmasi, unit kembali ke pool otomatis; booking lagi saja. Memilih unit yang sudah diambil ditolak seketika ("stok habis") — pilih kode kosong lain.

## Melacak booking Anda

Di **Lacak Booking** (`/lacak-booking`), masukkan kode booking untuk melihat status (`PENDING_SOFT_HOLD` → `APPROVED` → `COMPLETED`, atau `REJECTED` dengan alasan admin), kode unit Anda, durasi, dan total estimasi. Simpan kodenya — Anda membutuhkannya lagi untuk ulasan.

## Ulasan setelah masa sewa

Begitu admin menandai masa sewa Anda **Completed**, halaman pelacakan membuka form ulasan (rating 1–5 + komentar). Ulasan adalah evaluasi internal kualitas — dianalisis AI untuk dasbor admin dan **tidak ditampilkan di halaman publik**. Satu ulasan per booking; tidak dapat diubah setelah dikirim.

## Asisten chat

Widget chat melayang menjawab pertanyaan umum (ketersediaan, fasilitas, cara booking, simulasi biaya) kapan saja. Masalah fasilitas yang dilaporkan di sana otomatis tercatat sebagai tiket prioritas untuk admin — sebutkan kode unit Anda (mis. `D10`) dalam pesan agar tiket membawanya. Jika Anda sudah booking, widget dapat mempersonalisasi jawaban bila kode booking Anda dilampirkan.

---

# Bagian II — Panduan Admin (PMS)

Masuk di `/login` dengan akun admin (diseed dari env server saat first deploy). Semua halaman PMS berada di `/admin/*`.

## Operasional harian

- **Ringkasan (`/admin`)** — Kartu KPI (total/terisi/tersedia, booking pending, tiket terbuka), booking terbaru, dan tiket terbuka sekilas.
- **Bookings (`/admin/bookings`)** — Filter berdasarkan status; buka booking untuk melihat customer, kode unit, add-on, dan total.
  - **Setujui** (catatan opsional): soft-hold menjadi `APPROVED` — unit tetap terisi dan stok publik langsung berkurang. Klik dua kali aman (upaya kedua ditolak).
  - **Tolak** (alasan wajib): unit langsung lepas.
  - **Tandai Selesai**: mengakhiri masa sewa — unit menjadi kosong, tamu membuka form ulasannya.
  - Approve tidak mungkin setelah soft-hold 24 jam kedaluwarsa (tamu harus booking ulang); menolak hold kedaluwarsa tetap boleh.
- **Kamar & unit (`/admin/rooms`)** — Tambah/edit/hapus tipe kamar (harga, fasilitas, deskripsi); unggah thumbnail/galeri (otomatis dikonversi ke WebP di browser, diunggah langsung ke storage via presigned URL); modal **Kelola Unit** mengelola kode unit dan status `ACTIVE`/`INACTIVE` (maintenance). Unit dengan riwayat booking tidak dapat dihapus atau dinonaktifkan saat terisi.
- **Add-ons (`/admin/addons`)** — Ekstra bulanan atau harian beserta harga; mengedit add-on tidak pernah mengubah booking lampau (harga di-snapshot).
- **Tickets (`/admin/tickets`)** — Laporan keluhan fasilitas yang dieskalasi otomatis dari Asisten Chat Website lengkap dengan ringkasan/prioritas AI. Tandai Selesai setelah diperbaiki; resolve dua kali ditolak dengan aman.
- **Reviews (`/admin/reviews`)** — Ringkasan sentimen (persentase positif, jumlah) dan daftar ulasan internal pasca-sewa (`sentiment` dapat `null` = menunggu analisis). **Backfill Analisis Sentimen** menjalankan ulang klasifikasi untuk ulasan yang belum teranalisis (mis. setelah outage AI).
- **Analytics (`/admin/analytics`)** — Set KPI yang sama plus grafik forecast okupansi (historis 12 bulan vs proyeksi 1–6 bulan ke depan beserta batas kepercayaan). Perhatikan `warnings` model — forecast mendekati horizon model berdegradasi graceful, dan melewatinya endpoint melaporkan tidak tersedia sampai model dilatih ulang. Untuk visualisasi bisnis lengkap tim DS, dasbor **Streamlit** tersedia di https://dashboard-kost-rindang.streamlit.app/ (dataset DS sendiri, bukan data live PMS).

## Bot WhatsApp Admin (menghubungkan nomor Anda)

Bot menjawab pertanyaan **Anda** soal stok/operasional di WhatsApp (mis. "stok kosong berapa?", "berapa booking pending?") memakai data real-time — ini khusus admin; pelanggan mendapat asisten yang sama di widget web.

1. Buka **Koneksi WhatsApp** (`/admin/whatsapp`), klik **Siapkan Sesi** — panel membuat sesi dan memasukkannya.
2. Panel menampilkan kode QR (berotasi sendiri mengikuti WhatsApp setiap ~20 detik). Pindai dengan HP admin: WhatsApp → **Perangkat Tertaut → Tautkan perangkat**.
3. Saat status berubah ke **WORKING**, kirim pesan ke nomor bot seperti chat biasa. Disconnect (`FAILED`) dapat di-restart dari panel yang sama; bila WhatsApp men-unlink perangkat, Anda mungkin perlu memindai lagi.

Pakai nomor admin khusus yang siap hilang — WhatsApp membatasi klien tidak resminya. Detail teknis lengkap: `kos-rindang-backend/docs/whatsapp-setup.md`.

## Pemecahan masalah

| Gejala | Penyebab & tindakan |
|---|---|
| Tamu bilang sudah transfer tapi booking kedaluwarsa | Soft-hold lewat (24 jam) — minta booking ulang unit yang sama, lalu approve segera. |
| Unit `soft_held` tapi tak ada yang bayar | Hold tamu sedang aktif — otomatis lepas saat kedaluwarsa; tak perlu tindakan. |
| Ulasan macet tanpa sentimen | AI service mati saat submit → **Backfill Analisis Sentimen** di halaman Reviews. |
| Forecast `502`/tidak tersedia | AI service mati atau horizon model terlewati (model MVP hanya sampai 2027) — cek banner warnings; pelatihan ulang adalah tugas DS. |
| Foto kamar tidak muncul | Pastikan unggahan WebP selesai (PUT presigned) sebelum menyimpan; kamar menyimpan *key* objek, URL publik diturunkan dari pengaturan storage. |
| Tiket chat tanpa nomor kamar | Tamu tidak menyebut unit — tanyakan di follow-up WhatsApp normal; prioritas/kategori tetap tercatat. |
