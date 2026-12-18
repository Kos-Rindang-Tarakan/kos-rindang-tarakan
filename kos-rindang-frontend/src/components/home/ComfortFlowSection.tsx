import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useBookingStore } from "../../stores/useBookingStore.ts";

const BOOKING_STEPS = [
  {
    code: "01 · Pilih Tipe",
    title: "Tinjau Fasilitas & Stok",
    description:
      "Bandingkan spesifikasi tipe kamar, ketersediaan stok real-time, serta add-ons sesuai kebutuhan harian Anda.",
  },
  {
    code: "02 · Isi Formulir",
    title: "Kunci Jadwal Sementara",
    description:
      "Masukkan data diri, tanggal masuk, dan durasi sewa 1–24 bulan untuk menahan unit kamar pilihan Anda secara aman.",
  },
  {
    code: "03 · Validasi Admin",
    title: "Konfirmasi & Serah Terima",
    description:
      "Kirim kode booking ke WhatsApp Admin untuk validasi pembayaran, pantau statusnya, lalu serah terima kunci.",
  },
] as const;

const STEP_DELAYS = ["delay-200", "delay-[350ms]", "delay-500"] as const;

export function ComfortFlowSection() {
  const openBooking = useBookingStore((state) => state.openBooking);
  const sectionRef = useRef<HTMLElement | null>(null);

  const [prefersReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion);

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

  return (
    <section
      ref={sectionRef}
      id="tentang"
      className="relative w-full bg-[#06372c] bg-[radial-gradient(circle_at_18%_35%,rgba(17,77,55,0.92)_0%,rgba(9,48,34,0.45)_48%,rgba(5,30,21,0.96)_100%)] text-white overflow-hidden min-h-[560px] lg:min-h-[calc(100vh-74px)] flex flex-col justify-center"
    >
      <svg
        width="0"
        height="0"
        className="absolute pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="sCurveMask" clipPathUnits="objectBoundingBox">
            <path d="M 0.22,0 C 0.26,0.16 0.13,0.23 0.14,0.36 C 0.15,0.52 0.34,0.61 0.52,0.72 C 0.69,0.82 0.81,0.93 0.92,1 L 1,1 L 1,0 Z" />
          </clipPath>
          <clipPath id="sCurveDepthMask" clipPathUnits="objectBoundingBox">
            <path d="M 0.13,0 C 0.10,0.14 0.04,0.24 0.06,0.38 C 0.08,0.51 0.23,0.58 0.36,0.66 L 0.52,0.72 L 0.32,0 Z" />
          </clipPath>
        </defs>
      </svg>

      <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 lg:py-16">
        <div className="w-full lg:w-[62%] xl:w-[60%] lg:pr-6 flex flex-col justify-center">
          <div
            className={`transition-all duration-700 ease-out ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-6"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-emas mb-2.5">
              KENYAMANAN PENGHUNI
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[34px] xl:text-[40px] font-extrabold leading-[1.14] tracking-tight text-white max-w-[490px] xl:max-w-[560px]">
              Lingkungan Rindang untuk Istirahat Setelah Jam Kerja
            </h2>
            <p className="mt-3 text-sm text-[#c4d6d0] leading-[1.6] max-w-[465px] xl:max-w-[530px]">
              Suasana pekarangan yang teduh dan tata kelola kamar yang teratur
              membuat banyak pekerja betah menetap jangka panjang—sebagian
              penghuni bahkan bertahan hingga 5–7 tahun.
            </p>
          </div>

          <div className="mt-7 max-w-[575px] xl:max-w-[680px]">
            <div
              className={`mb-3.5 transition-all duration-700 ease-out delay-150 ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-5"
              }`}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coklat-emas">
                ALUR PEMESANAN
              </p>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white mt-0.5">
                Tiga Langkah Menempati Kamar
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 xl:gap-3.5">
              {BOOKING_STEPS.map((step, index) => (
                <div
                  key={step.code}
                  className={`transition-all duration-700 ease-out ${STEP_DELAYS[index]} ${
                    isVisible
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-6"
                  }`}
                >
                  <div className="h-full rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 xl:p-4 transition-all duration-200 hover:-translate-y-1 hover:bg-white/[0.1] hover:border-coklat-emas/40 hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.45)] group">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-coklat-emas mb-1.5">
                      {step.code}
                    </span>
                    <h4 className="font-display text-sm font-bold text-white leading-snug group-hover:text-coklat-emas transition-colors duration-200">
                      {step.title}
                    </h4>
                    <p className="text-[11.5px] text-[#b4cbc4] mt-1.5 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className={`mt-7 transition-all duration-700 ease-out delay-[600ms] ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-5"
            }`}
          >
            <button
              type="button"
              onClick={() => openBooking()}
              className="group inline-flex items-center gap-2.5 bg-coklat-emas hover:bg-[#ebd09e] hover:-translate-y-0.5 active:scale-[0.99] text-rindang-900 font-bold text-xs sm:text-sm px-7 py-3.5 rounded-full shadow-[0_10px_25px_-5px_rgba(223,187,130,0.35)] transition-all duration-200 cursor-pointer"
            >
              <span>Booking Mandiri</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative w-full h-[320px] sm:h-[380px] lg:h-auto lg:w-[46%] lg:absolute lg:inset-y-0 lg:right-0 z-10 pointer-events-none select-none">
        <div
          className={`hidden lg:block absolute inset-0 z-10 backdrop-blur-[6px] bg-[linear-gradient(180deg,rgba(27,107,78,0.58)_0%,rgba(9,48,34,0.35)_100%)] [clip-path:url(#sCurveDepthMask)] [-webkit-clip-path:url(#sCurveDepthMask)] transition-opacity duration-1000 ease-out ${
            isVisible ? "opacity-100" : "opacity-0"
          }`}
        />

        <div className="relative w-full h-full z-20 overflow-hidden bg-[#0a4a3c] [clip-path:ellipse(115%_88%_at_50%_88%)] [-webkit-clip-path:ellipse(115%_88%_at_50%_88%)] lg:[clip-path:url(#sCurveMask)] lg:[-webkit-clip-path:url(#sCurveMask)]">
          <img
            src="/images/kamar-exclusive-balkon-belakang.jpg"
            alt="Interior kamar Exclusive dengan kulkas dan pintu menuju balkon belakang Kos Rindang Tarakan"
            className={`w-full h-full object-cover object-center transition-all duration-1000 ease-out ${
              isVisible ? "scale-[1.02] opacity-100" : "scale-110 opacity-75"
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#093022]/30 via-transparent to-amber-200/10" />
        </div>

        <svg
          className="hidden lg:block absolute inset-0 w-full h-full z-30 pointer-events-none"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="metallicGoldStroke"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#f6dc94" />
              <stop offset="45%" stopColor="#DFBB82" />
              <stop offset="75%" stopColor="#f6dc94" />
              <stop offset="100%" stopColor="#C49A6C" />
            </linearGradient>
          </defs>
          <path
            d="M 220,0 C 260,160 130,230 140,360 C 150,520 340,610 520,720 C 690,820 810,930 920,1000"
            pathLength={100}
            fill="none"
            stroke="url(#metallicGoldStroke)"
            strokeWidth="3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            style={{
              strokeDasharray: 100,
              strokeDashoffset: isVisible ? 0 : 100,
              opacity: isVisible ? 1 : 0,
              transition: prefersReducedMotion
                ? "none"
                : "stroke-dashoffset 1.25s cubic-bezier(0.22, 1, 0.36, 1) 200ms, opacity 0.25s ease-out 180ms",
            }}
          />
        </svg>
      </div>
    </section>
  );
}
