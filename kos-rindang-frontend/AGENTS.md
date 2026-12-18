# AGENTS.md — Panduan Kerja Frontend Kos Rindang Tarakan

Dokumen ini menjadi panduan wajib bagi AI coding agent maupun developer yang berkontribusi di repositori `kos-rindang-frontend`.

---

## 1. Tech Stack & Tooling

- **Runtime & Package Manager**: Bun (`bun install`, `bun run dev`, `bun run build`)
- **Framework**: React 19 + TypeScript (Strict Mode) + Vite 8
- **Routing**: React Router (`react-router-dom`)
- **State Management**: Zustand (`src/stores/`)
- **HTTP Client**: Axios (`src/api/axiosClient.ts`) dengan `withCredentials: true`
- **Styling**: Tailwind CSS v4 dengan Brand Design Tokens resmi Kos Rindang Tarakan (`src/styles/index.css`)
- **Icons**: `lucide-react` (dilarang memakai ikon AI atau emoji sebagai ikon UI)
- **Linting, Testing & Typecheck**: `oxlint` (`bun run lint`), `bun test` (`bun run test`), dan `tsc -b --noEmit` (`bun run typecheck`)

---

## 2. Aturan Kontrak API Spec (Wajib Patuh)

- Referensi tunggal kontrak API adalah repositori `/home/fazy/projek/KOSRINDANG/kos-rindang-api-spec`.
- **DILARANG keras** mengubah spesifikasi API, nama field, path endpoint, HTTP method, atau struktur response/request tanpa pemberitahuan dan persetujuan eksplisit dari pemilik proyek.
- Seluruh tipe TypeScript di `src/types/*.ts` dan data dummy di `src/mocks/*.json` **wajib 100% cocok** dengan kontrak di `kos-rindang-api-spec`.
- Pengalihan antara mode mock dan API asli dilakukan **hanya** melalui environment variable:
  - `VITE_USE_MOCK=true` → Service Layer mengambil/memproses data dari `src/mocks/*.json`
  - `VITE_USE_MOCK=false` → Service Layer memanggil `axiosClient` menuju `VITE_API_BASE_URL`
- Komponen React dan halaman (`src/pages`, `src/components`) **tidak boleh** memanggil Axios atau membaca `src/mocks/*.json` secara langsung; seluruh akses data wajib lewat **Service Layer (`src/services/`)** atau **Zustand Store (`src/stores/`)**.

---

## 3. Arsitektur & Standar Penulisan Kode

```text
src/
├── types/        # Kontrak tipe TypeScript 1:1 dengan kos-rindang-api-spec
├── api/          # Konfigurasi Axios Client & error normalization
├── config/       # Konstanta situs & kontak resmi
├── mocks/        # Data JSON statis untuk mode VITE_USE_MOCK=true
├── services/     # Layer pemanggil data (switch Mock JSON vs Axios Client)
├── stores/       # Zustand state management per domain
├── utils/        # Pure helper functions (formatter, mapping status)
├── layouts/      # Layout wrapper (PublicLayout, dsb.)
├── components/   # Komponen modular terpisah per domain (ui, layout, home, rooms, calculator, tracking, modals, chat)
├── pages/        # Komposisi halaman per route (tetap tipis & mudah dibaca)
├── routes/       # Definisi React Router & route guards
└── styles/       # Tailwind CSS & Brand Tokens
```

### Prinsip Clean Code
1. **Modular & Mudah Dibaca**: Pecah komponen besar menjadi sub-komponen kecil yang memiliki satu tanggung jawab jelas agar alur kode mudah diikuti manusia.
2. **Self-Documenting Code**: Tulis kode yang rapi, deskriptif, dan terformat baik tanpa menjejali file dengan komentar penjelasan yang tidak perlu.
3. **TypeScript Ketat**: Hindari `any`; gunakan tipe eksplisit dari `src/types/`.
4. **Konsisten dengan Brand Kit**: Gunakan palet warna `rindang-*`, `coklat-*`, tipografi `Outfit` (display/heading) dan `Montserrat` (body/UI), serta aset resmi di `public/images/`.
5. **Tanpa Ikon AI**: Gunakan `lucide-react` untuk seluruh ikon antarmuka dan aset resmi Kos Rindang untuk ikon brand.

---

## 4. Aturan Git Commit (Wajib Rapi & Atomik)

Setiap perubahan yang dikerjakan **harus** di-commit dengan rapi dan atomik — jangan menumpuk berbagai fitur yang tidak berhubungan ke dalam satu commit besar.

### Format Pesan Commit (Conventional Commits)
Gunakan format `<type>: <ringkasan singkat dalam bahasa Inggris atau Indonesia yang konsisten>`:
- `feat:` penambahan fitur atau halaman baru
- `fix:` perbaikan bug atau penyesuaian perilaku error
- `refactor:` perapihan struktur kode tanpa mengubah perilaku fungsional
- `style:` perubahan tampilan/styling tanpa mengubah logika bisnis
- `docs:` pembuatan atau pembaruan dokumentasi (`AGENTS.md`, `README.md`, `docs/*.md`)
- `chore:` konfigurasi build, dependensi, lint, aset, atau setup proyek

### Checklist Wajib Sebelum Commit
1. Pastikan tidak ada file sensitif (`.env`) ikut ter-stage (`git status`).
2. Jalankan pemeriksaan wajib dan pastikan seluruhnya lulus tanpa error:
   ```bash
   bun run test
   bun run typecheck
   bun run lint
   bun run build
   ```
3. Commit perubahan per lingkup logis (misal terpisah antara setup dependensi, core data layer, komponen UI, halaman publik, dan autentikasi).
