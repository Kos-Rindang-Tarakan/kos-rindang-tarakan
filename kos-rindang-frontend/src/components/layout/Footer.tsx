import { Link } from 'react-router-dom'
import { SITE_CONFIG } from '../../config/siteConfig.ts'

export function Footer() {
  return (
    <footer className="bg-rindang-950 text-gray-300 pt-14 pb-9">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-9 pb-10 border-b border-white/10">
          <div className="max-w-sm">
            <div className="mb-4">
              <img
                src="/images/logo-transparent-gold.png"
                alt={`Logo ${SITE_CONFIG.fullBrandName}`}
                className="h-20 w-auto object-contain"
              />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-coklat-emas mb-2">
              {SITE_CONFIG.tagline}
            </p>
            <p className="text-xs text-gray-400 leading-relaxed max-w-xs">
              Hunian bulanan khusus pekerja kantoran dan profesional di{' '}
              {SITE_CONFIG.city}.
            </p>
            <div className="mt-3 flex flex-col gap-1 text-xs">
              <a
                href={`https://wa.me/${SITE_CONFIG.adminWaNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-coklat-emas hover:underline font-medium"
              >
                WhatsApp: {SITE_CONFIG.adminWaDisplay}
              </a>
              <a
                href={SITE_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Google Maps: {SITE_CONFIG.fullBrandName}
              </a>
            </div>
          </div>

          <div className="md:min-w-[220px]">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-coklat-emas mb-3.5">
              Halaman
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/kamar" className="hover:text-white transition-colors">
                  Katalog Kamar &amp; Fasilitas
                </Link>
              </li>
              <li>
                <Link to="/rekomendasi" className="hover:text-white transition-colors">
                  Rekomendasi Kamar AI
                </Link>
              </li>
              <li>
                <Link to="/kalkulator" className="hover:text-white transition-colors">
                  Kalkulator Biaya Sewa
                </Link>
              </li>
              <li>
                <Link
                  to="/lacak-booking"
                  className="hover:text-white transition-colors"
                >
                  Lacak Booking &amp; Ulasan
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Masuk Akun
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <p>&copy; 2026 {SITE_CONFIG.fullBrandName} · Capstone Asah 2026 (Tim A26-CS003)</p>
          <p className="text-coklat-emas/90 font-medium">{SITE_CONFIG.tagline}</p>
        </div>
      </div>
    </footer>
  )
}
