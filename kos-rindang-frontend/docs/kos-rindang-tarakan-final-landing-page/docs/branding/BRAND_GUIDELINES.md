# Brand Identity Guidelines — Kos Rindang Tarakan

**Tagline:** *Hunian Asri. Hidup Lebih Nyaman.*  
**Lokasi:** Tarakan, Kalimantan Utara  
**Target Utama:** Pekerja kantoran dan profesional di Tarakan

---

## 1. Logo & Variasi Aset (`logos/`)

- `logo-primary-dark.png` — Logo utama (1024×1024) di atas latar solid Deep Forest `#093022`.
- `logo-transparent-gold.png` — Logo transparan warna Champagne `#DFBB82` untuk header, hero, dan footer hijau tua.
- `logo-transparent-green.png` — Logo transparan warna Deep Forest `#093022` untuk latar putih, kwitansi, dan dokumen cetak.
- `logo-icon-transparent-gold.png` — Ikon atap + daun transparan untuk watermark atau header ringkas.
- `logo-icon-square-512.png`, `apple-touch-icon-180.png`, `favicon-64.png` — Ikon persegi & favicon browser.

---

## 2. Palet Warna Solid (Dominan Hijau & Coklat Muda)

| Nama Warna | HEX | Fungsi Utama |
| :--- | :--- | :--- |
| **Evergreen 950** | `#051E15` | Footer & latar gelap terdalam |
| **Deep Forest 900** | `#093022` | Warna utama brand, header, hero, latar logo |
| **Emerald 800** | `#114D37` | Aksen hijau gelap & hover |
| **Leaf 700** | `#1B6B4E` | Aksen hijau segar & elemen aktif |
| **Mint 100** | `#E9F4EF` | Badge kamar tersedia & surface hijau lembut |
| **Coklat Muda** | `#C49A6C` | **Warna utama Shiny Button CTA** |
| **Coklat Muda Hover** | `#B38656` | State hover pada Shiny Button |
| **Champagne Logo** | `#DFBB82` | Warna emas logo & teks highlight di latar gelap |
| **Teak 700** | `#8F6632` | Aksen teks hangat & harga di atas latar putih |
| **Cream 100** | `#FAF5EE` | Latar section sekunder yang hangat |

---

## 3. Tipografi Resmi (Google Fonts)

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Outfit:wght@600;700;800&display=swap" rel="stylesheet" />
```

- **Headline — Outfit (`700 Bold` & `800 ExtraBold`):** Judul hero, heading section, angka statistik, dan judul kartu kamar.
- **Paragraf & UI — Montserrat (`400`, `500`, `600`, `700`):** Paragraf, navigasi, tombol, label form, tabel, dan harga.

---

## 4. Komponen Resmi: Shiny Button (Coklat Muda)

Tombol CTA utama menggunakan warna solid **Coklat Muda (`#C49A6C`)** dengan efek kilau diagonal saat *hover* (`1500ms`):

```html
<button class="inline-flex justify-center whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold text-white bg-[#C49A6C] hover:bg-[#B38656] shadow focus:outline-none focus:ring focus:ring-[#C49A6C]/50 relative overflow-hidden before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(45deg,transparent_25%,theme(colors.white/.55)_50%,transparent_75%,transparent_100%)] before:bg-[length:250%_250%,100%_100%] before:bg-[position:200%_0,0_0] before:bg-no-repeat before:[transition:background-position_0s_ease] hover:before:bg-[position:-100%_0,0_0] hover:before:duration-[1500ms]">
  Booking Mandiri
</button>
```
