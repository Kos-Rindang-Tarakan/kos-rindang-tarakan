import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const SAMPLE_PROFILE_CHIPS = [
  "Pekerja kantoran",
  "29 Tahun",
  "Jarak 2 km",
  "WiFi lebih cepat",
] as const;

export function RecommendationTeaserSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [prefersReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion);
  const [scores, setScores] = useState({
    exclusive: 0,
    deluxe: 0,
    ekonomi: 0,
  });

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
      const duration = 1000;
      const startTime = performance.now();

      const tick = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        setScores({
          exclusive: Math.round(88 * eased),
          deluxe: Math.round(76 * eased),
          ekonomi: Math.round(64 * eased),
        });

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    }, 260);

    return () => {
      window.clearTimeout(startDelay);
      window.cancelAnimationFrame(rafId);
    };
  }, [isVisible, prefersReducedMotion]);

  const exclusiveScore = prefersReducedMotion ? 88 : scores.exclusive;
  const deluxeScore = prefersReducedMotion ? 76 : scores.deluxe;
  const ekonomiScore = prefersReducedMotion ? 64 : scores.ekonomi;

  return (
    <section
      ref={sectionRef}
      id="teaser-rekomendasi"
      className="py-14 sm:py-16 lg:py-12 lg:min-h-[calc(100vh-74px)] flex flex-col justify-center bg-white border-t border-rindang-900/10 overflow-x-clip"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div
            className={`lg:col-span-6 order-2 lg:order-1 transition-all duration-700 ease-out delay-150 ${
              isVisible
                ? "opacity-100 translate-x-0"
                : "opacity-0 -translate-x-6"
            }`}
          >
            <div className="bg-rindang-50 rounded-3xl p-6 sm:p-7 border border-rindang-900/10 shadow-card space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-rindang-900/10">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coklat-tua">
                    PRATINJAU REKOMENDASI AI
                  </p>
                  <h3 className="font-display text-lg font-extrabold text-rindang-900 mt-0.5">
                    Peringkat Kecocokan Profil
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-rindang-900 text-coklat-emas text-[11px] font-bold shrink-0">
                  6 Faktor Profil
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_PROFILE_CHIPS.map((chip) => (
                  <span
                    key={chip}
                    className="px-2.5 py-1 rounded-full bg-white border border-rindang-900/10 text-[11px] font-semibold text-rindang-900"
                  >
                    {chip}
                  </span>
                ))}
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl bg-coklat-soft border border-coklat-muda/40 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-rindang-900 text-sm">
                        1. Tipe Exclusive
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rindang-900 text-coklat-emas text-[10px] font-bold">
                        Rekomendasi Utama
                      </span>
                    </div>
                    <span className="font-bold text-coklat-tua tabular-nums shrink-0">
                      {exclusiveScore}% Match
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-white overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-rindang-900 transition-[width] duration-1000 ease-out delay-300 ${
                        isVisible ? "w-[88%]" : "w-0"
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-ink-muted mt-2">
                    Rp 2.000.000/bln · AC · WiFi gratis · Dapur mini · Balkon
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-rindang-900/10 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-rindang-900">
                      2. Tipe Deluxe
                    </span>
                    <span className="font-bold text-rindang-700 tabular-nums">
                      {deluxeScore}% Match
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-rindang-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-rindang-700 transition-[width] duration-1000 ease-out delay-[420ms] ${
                        isVisible ? "w-[76%]" : "w-0"
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1.5">
                    Rp 1.250.000/bln · AC · Kamar mandi dalam · WiFi gratis
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-rindang-900/10 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-rindang-900">
                      3. Tipe Ekonomi
                    </span>
                    <span className="font-bold text-ink-muted tabular-nums">
                      {ekonomiScore}% Match
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-rindang-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-coklat-muda transition-[width] duration-1000 ease-out delay-[540ms] ${
                        isVisible ? "w-[64%]" : "w-0"
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1.5">
                    Rp 750.000/bln · Listrik &amp; air gratis · Dapur umum
                  </p>
                </div>
              </div>

              <Link
                to="/rekomendasi"
                className="group rounded-2xl bg-rindang-900 hover:bg-rindang-800 text-white p-4 flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <p className="text-[11px] text-emerald-100/75">
                    Sesuaikan Profil Anda Sendiri
                  </p>
                  <p className="font-display text-base sm:text-lg font-extrabold text-coklat-emas mt-0.5">
                    Lihat Skor Kecocokan &amp; Saran Add-ons
                  </p>
                </div>
                <span className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-coklat-muda text-white flex items-center justify-center transition-colors shrink-0">
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </div>
          </div>

          <div
            className={`lg:col-span-6 order-1 lg:order-2 transition-all duration-700 ease-out ${
              isVisible
                ? "opacity-100 translate-x-0"
                : "opacity-0 translate-x-6"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua mb-3">
              REKOMENDASI KAMAR AI
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[40px] font-extrabold text-rindang-900 leading-[1.14] tracking-tight">
              Temukan Tipe Kamar yang Paling Sesuai Profil Anda
            </h2>
            <p className="mt-3.5 text-sm sm:text-[15px] text-ink-muted leading-relaxed max-w-lg">
              Masih menimbang antara Ekonomi, Deluxe, atau Exclusive? Lengkapi
              profil singkat Anda agar sistem rekomendasi menyusun peringkat
              tipe kamar paling tepat lengkap dengan fasilitas yang cocok.
            </p>

            <div className="mt-6 space-y-4">
              <div
                className={`flex items-start gap-3.5 transition-all duration-700 ease-out delay-150 ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
              >
                <SlidersHorizontal className="w-6 h-6 text-rindang-900 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-rindang-900">
                    Analisis 6 Faktor Profil Penghuni
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Mempertimbangkan pekerjaan, usia, jarak lokasi kerja atau
                    kampus, alasan memilih kos, dan fasilitas tambahan incaran.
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
                <Target className="w-6 h-6 text-rindang-900 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-rindang-900">
                    Skor Kecocokan &amp; Saran Add-ons Relevan
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Tampilkan persentase kecocokan tiap tipe kamar beserta daftar
                    fasilitas yang cocok dan rekomendasi layanan tambahan.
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
                <Compass className="w-6 h-6 text-rindang-900 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-rindang-900">
                    Langsung Lanjut ke Kalkulator atau Booking
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Dari hasil rekomendasi, Anda dapat langsung membuka detail
                    kamar, menghitung estimasi biaya, atau mengajukan booking.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7">
              <Link
                to="/rekomendasi"
                className="btn-shiny-brown group inline-flex items-center justify-center whitespace-nowrap rounded-full px-7 py-3.5 text-xs sm:text-sm font-bold shadow gap-2 transition-transform duration-200 active:scale-[0.98]"
              >
                <span>Coba Rekomendasi Kamar</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
