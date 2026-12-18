import {
  ArrowRight,
  ArrowUpRight,
  CalendarRange,
  Layers,
  Receipt,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const PREVIEW_BREAKDOWN_ITEMS = [
  {
    label: "Sewa Kamar Deluxe",
    detail: "6 bulan × Rp 1.250.000",
    amount: "Rp 7.500.000",
    highlighted: true,
  },
  {
    label: "Laundry Bulanan (Max 20kg)",
    detail: "6 bulan × Rp 150.000 · Add-on bulanan",
    amount: "Rp 900.000",
    highlighted: false,
  },
  {
    label: "Extra Bed",
    detail: "2 hari × Rp 20.000 · Add-on harian",
    amount: "Rp 40.000",
    highlighted: false,
  },
] as const;

const PREVIEW_ESTIMATE_TOTAL = 8_440_000;

export function CalculatorTeaserSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [prefersReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion);
  const [animatedTotal, setAnimatedTotal] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || isVisible) return;
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [isVisible, prefersReducedMotion]);

  useEffect(() => {
    if (!isVisible || prefersReducedMotion) return;

    let rafId = 0;
    const startDelay = window.setTimeout(() => {
      const duration = 1100;
      const startTime = performance.now();

      const tick = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        setAnimatedTotal(
          progress < 1
            ? Math.round((PREVIEW_ESTIMATE_TOTAL * eased) / 50000) * 50000
            : PREVIEW_ESTIMATE_TOTAL,
        );

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    }, 300);

    return () => {
      window.clearTimeout(startDelay);
      window.cancelAnimationFrame(rafId);
    };
  }, [isVisible, prefersReducedMotion]);

  const estimateTotal = prefersReducedMotion
    ? PREVIEW_ESTIMATE_TOTAL
    : animatedTotal;

  return (
    <section
      ref={sectionRef}
      id="teaser-kalkulator"
      className="py-14 sm:py-16 lg:py-12 lg:min-h-[calc(100vh-74px)] flex flex-col justify-center bg-rindang-50 border-t border-rindang-900/10 overflow-x-clip"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div
            className={`lg:col-span-6 transition-all duration-700 ease-out ${
              isVisible
                ? "opacity-100 translate-x-0"
                : "opacity-0 -translate-x-6"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua mb-3">
              KALKULATOR BIAYA SEWA
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[40px] font-extrabold text-rindang-900 leading-[1.14] tracking-tight">
              Simulasikan Biaya Sewa Secara Transparan
            </h2>
            <p className="mt-3.5 text-sm sm:text-[15px] text-ink-muted leading-relaxed max-w-lg">
              Hitung total biaya sewa 1–24 bulan lengkap dengan fasilitas
              tambahan (add-ons) bulanan maupun harian agar perencanaan anggaran
              tinggal Anda jelas sejak awal.
            </p>

            <div className="mt-6 space-y-4">
              <div
                className={`flex items-start gap-3.5 transition-all duration-700 ease-out delay-150 ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
              >
                <CalendarRange className="w-6 h-6 text-rindang-900 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-rindang-900">
                    Simulasi Durasi 1–24 Bulan
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Hitung otomatis total sewa kamar bulanan sesuai rencana masa
                    kerja Anda di Tarakan.
                  </p>
                </div>
              </div>

              <div
                className={`flex items-start gap-3.5 transition-all duration-700 ease-out delay-300 ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
              >
                <Layers className="w-6 h-6 text-rindang-900 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-rindang-900">
                    Add-ons Bulanan &amp; Harian Transparan
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Tambahkan layanan laundry, kebersihan kamar, parkir mobil,
                    hingga extra bed harian dengan perhitungan yang jelas.
                  </p>
                </div>
              </div>

              <div
                className={`flex items-start gap-3.5 transition-all duration-700 ease-out delay-[420ms] ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
              >
                <Receipt className="w-6 h-6 text-rindang-900 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-rindang-900">
                    Rincian Real-Time &amp; Siap Booking
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Lihat breakdown tiap komponen biaya secara langsung dan bawa
                    pilihan simulasi Anda ke formulir Booking Mandiri.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7">
              <Link
                to="/kalkulator"
                className="btn-shiny-brown group inline-flex items-center justify-center whitespace-nowrap rounded-full px-7 py-3.5 text-xs sm:text-sm font-bold shadow gap-2 transition-transform duration-200 active:scale-[0.98]"
              >
                <span>Hitung Estimasi Biaya</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <div
            className={`lg:col-span-6 transition-all duration-700 ease-out delay-150 ${
              isVisible
                ? "opacity-100 translate-x-0"
                : "opacity-0 translate-x-6"
            }`}
          >
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-rindang-900/10 shadow-card space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-gray-100">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coklat-tua">
                    PRATINJAU RINCIAN BIAYA
                  </p>
                  <h3 className="font-display text-lg font-extrabold text-rindang-900 mt-0.5">
                    Simulasi Sewa Tipe Deluxe
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-rindang-100 text-rindang-900 text-[11px] font-bold shrink-0">
                  6 Bulan
                </span>
              </div>

              <div className="space-y-3">
                {PREVIEW_BREAKDOWN_ITEMS.map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                      item.highlighted
                        ? "bg-coklat-soft border-coklat-muda/35"
                        : "bg-rindang-50 border-rindang-900/10"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-rindang-900">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-ink-muted mt-0.5">
                        {item.detail}
                      </p>
                    </div>
                    <span className="font-display text-sm font-extrabold text-coklat-tua tabular-nums shrink-0">
                      {item.amount}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                to="/kalkulator"
                className="group rounded-2xl bg-rindang-900 hover:bg-rindang-800 text-white p-4 flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <p className="text-[11px] text-gray-300">
                    Total Estimasi · Deluxe 6 Bln + 2 Add-ons
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-extrabold text-coklat-emas mt-0.5 tabular-nums">
                    Rp {estimateTotal.toLocaleString("id-ID")}
                  </p>
                </div>
                <span className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-coklat-muda text-white flex items-center justify-center transition-colors shrink-0">
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
