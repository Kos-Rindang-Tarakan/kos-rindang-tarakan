import { ArrowLeft, Home } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] bg-rindang-50 flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl border border-rindang-900/10 shadow-card p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rindang-900 text-coklat-emas flex items-center justify-center">
          <Home className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-coklat-tua">
          404 · HALAMAN TIDAK DITEMUKAN
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-rindang-900">
          Alamat Halaman Tidak Tersedia
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
          Halaman yang Anda cari mungkin telah dipindahkan atau tautannya tidak
          valid.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="btn-shiny-brown inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-semibold shadow"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
