import {
  ArrowRight,
  ClipboardCheck,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useRoomStore } from '../../stores/useRoomStore.ts'
import { formatRupiah } from '../../utils/formatters.ts'

export function TrackingTeaserSection() {
  const navigate = useNavigate()
  const rooms = useRoomStore((state) => state.rooms)
  const sectionRef = useRef<HTMLElement | null>(null)

  const [quickCode, setQuickCode] = useState('')
  const [prefersReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion)
  const [activeScanIndex, setActiveScanIndex] = useState(0)
  const [isCardHovered, setIsCardHovered] = useState(false)

  useEffect(() => {
    if (prefersReducedMotion || isVisible) return
    const node = sectionRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [isVisible, prefersReducedMotion])

  useEffect(() => {
    if (
      !isVisible ||
      prefersReducedMotion ||
      isCardHovered ||
      rooms.length <= 1
    ) {
      return
    }

    const interval = window.setInterval(() => {
      setActiveScanIndex((prev) => (prev + 1) % rooms.length)
    }, 2400)

    return () => window.clearInterval(interval)
  }, [isVisible, prefersReducedMotion, isCardHovered, rooms.length])

  const handleQuickTrack = (event: FormEvent) => {
    event.preventDefault()
    const clean = quickCode.trim()
    navigate(
      clean
        ? `/lacak-booking?code=${encodeURIComponent(clean.toUpperCase())}`
        : '/lacak-booking',
    )
  }

  return (
    <section
      ref={sectionRef}
      id="teaser-lacak-booking"
      className="relative w-full overflow-hidden py-14 sm:py-16 lg:py-12 lg:min-h-[calc(100vh-74px)] flex flex-col justify-center bg-rindang-900 bg-[radial-gradient(circle_at_82%_25%,rgba(27,107,78,0.42)_0%,rgba(9,48,34,0.92)_58%,rgba(5,30,21,0.98)_100%)] text-white"
    >
      <img
        src="/images/logo-icon-transparent-gold.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none hidden lg:block absolute -right-14 -bottom-14 w-80 opacity-[0.04]"
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div
            className={`lg:col-span-6 order-2 lg:order-1 transition-all duration-700 ease-out ${
              isVisible
                ? 'opacity-100 scale-100 blur-0'
                : 'opacity-0 scale-[0.96] blur-[3px]'
            }`}
          >
            <div
              onMouseEnter={() => setIsCardHovered(true)}
              onMouseLeave={() => setIsCardHovered(false)}
              className="bg-white rounded-3xl p-6 sm:p-7 shadow-[0_24px_55px_rgba(2,28,22,0.35)] text-rindang-900 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-rindang-900/10">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coklat-tua">
                    STOK KAMAR TERKINI
                  </p>
                  <h3 className="font-display text-lg font-extrabold text-rindang-900 mt-0.5">
                    Ketersediaan &amp; Status Pemesanan
                  </h3>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="relative flex w-1.5 h-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-600 opacity-60" />
                      <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    </span>
                    Tersedia
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <span className="relative flex w-1.5 h-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-600 opacity-65 [animation-delay:700ms]" />
                      <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-amber-600" />
                    </span>
                    Dalam Pemesanan
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {rooms.map((room, index) => {
                  const occupied = Math.max(
                    0,
                    room.total_units -
                      room.available_stock -
                      room.soft_held_units,
                  )
                  const isScanned =
                    isVisible &&
                    !prefersReducedMotion &&
                    !isCardHovered &&
                    rooms.length > 0 &&
                    index === activeScanIndex % rooms.length

                  return (
                    <div
                      key={room.id}
                      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:border-coklat-muda/50 hover:shadow-sm ${
                        isScanned
                          ? 'bg-white border-coklat-muda/55 shadow-sm ring-1 ring-coklat-muda/25'
                          : 'bg-rindang-50 border-rindang-900/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-rindang-900">
                            {room.name}
                          </p>
                          <span className="text-[11px] text-ink-muted font-medium">
                            {formatRupiah(room.monthly_price)}/bln
                          </span>
                        </div>
                        <p className="text-[11px] mt-0.5 text-ink-muted">
                          {occupied} terisi dari total {room.total_units} unit
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap text-xs font-bold">
                        <span
                          className={`inline-block transition-transform duration-300 ${
                            room.available_stock > 0
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          } ${isScanned ? 'scale-105' : ''}`}
                        >
                          {room.available_stock} Tersedia
                        </span>
                        <span className="text-gray-300">·</span>
                        <span className="text-amber-700">
                          {room.soft_held_units} Ditahan
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              <form
                onSubmit={handleQuickTrack}
                className="pt-2 border-t border-rindang-900/10 flex flex-col sm:flex-row gap-2"
              >
                <div className="relative flex-1 group">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 transition-all duration-200 group-focus-within:text-coklat-tua group-focus-within:scale-110" />
                  <input
                    type="text"
                    value={quickCode}
                    onChange={(event) => setQuickCode(event.target.value)}
                    placeholder="Masukkan kode booking (mis. KRT-20261205-009)"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-rindang-50 border border-rindang-900/15 text-xs font-medium text-rindang-900 placeholder:text-gray-400 transition-all duration-200 focus:outline-none focus:bg-white focus:border-coklat-muda focus:ring-2 focus:ring-coklat-muda/20"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-shiny-brown px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-transform duration-200 active:scale-[0.98]"
                >
                  Lacak Kode
                </button>
              </form>
            </div>
          </div>

          <div
            className={`lg:col-span-6 order-1 lg:order-2 transition-all duration-700 ease-out delay-150 ${
              isVisible
                ? 'opacity-100 scale-100 blur-0'
                : 'opacity-0 scale-[0.97] blur-[3px]'
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-emas mb-3">
              STOK TERKINI &amp; LACAK BOOKING
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[40px] font-extrabold text-white leading-[1.14] tracking-tight">
              Cek Stok Kamar &amp; Status Booking Anda
            </h2>
            <p className="mt-3.5 text-sm sm:text-[15px] text-emerald-50/85 leading-relaxed max-w-lg">
              Setiap pengajuan pemesanan langsung tercatat dengan kode unik dan
              perlindungan penahanan kamar sementara. Anda bisa memantau
              konfirmasi Admin hingga masa sewa selesai kapan saja.
            </p>

            <div className="mt-6 space-y-4">
              <div className="group flex items-start gap-3.5">
                <ShieldCheck className="w-6 h-6 text-coklat-emas shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-110" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-white">
                    Perlindungan Bebas Pesan Ganda
                  </p>
                  <p className="text-xs text-emerald-100/75 mt-0.5">
                    Kamar pilihan langsung ditahan sementara selama menunggu
                    konfirmasi Admin agar tidak terpesan penghuni lain.
                  </p>
                </div>
              </div>

              <div className="group flex items-start gap-3.5">
                <ClipboardCheck className="w-6 h-6 text-coklat-emas shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-110" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-white">
                    Pelacakan Mandiri &amp; Ulasan Pasca-Sewa
                  </p>
                  <p className="text-xs text-emerald-100/75 mt-0.5">
                    Cek status Menunggu Konfirmasi, Disetujui, hingga Selesai
                    cukup dengan kode booking tanpa perlu bolak-balik chat.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7">
              <Link
                to="/lacak-booking"
                className="group inline-flex items-center justify-center whitespace-nowrap rounded-full px-7 py-3.5 text-xs sm:text-sm font-bold text-rindang-900 bg-coklat-emas hover:bg-[#ebd09e] hover:-translate-y-0.5 active:scale-[0.99] shadow-[0_10px_25px_-5px_rgba(223,187,130,0.35)] transition-all duration-200 gap-2"
              >
                <span>Buka Halaman Lacak Booking</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}