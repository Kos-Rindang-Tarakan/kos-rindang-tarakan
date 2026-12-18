import { ArrowRight, BedDouble, ChevronRight, Crown, Home } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useBookingStore } from "../../stores/useBookingStore.ts";
import { useRoomStore } from "../../stores/useRoomStore.ts";
import { formatRupiah } from "../../utils/formatters.ts";

const ROOM_ICONS = [Home, BedDouble, Crown] as const;

export function RoomCollectionSection() {
  const rooms = useRoomStore((state) => state.rooms);
  const openDetail = useBookingStore((state) => state.openDetail);

  const sectionRef = useRef<HTMLElement | null>(null);
  const displayedRateRef = useRef(0);

  const [prefersReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion);
  const [displayedRate, setDisplayedRate] = useState(0);

  const totalUnits =
    rooms.reduce((sum, room) => sum + room.total_units, 0) || 46;
  const totalAvailable = rooms.reduce(
    (sum, room) => sum + room.available_stock,
    0,
  );
  const totalSoftHold = rooms.reduce(
    (sum, room) => sum + room.soft_held_units,
    0,
  );
  const occupied = Math.max(0, totalUnits - totalAvailable - totalSoftHold);
  const occupancyRate = Math.round((occupied / totalUnits) * 100);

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
    const duration = 900;
    const startValue = displayedRateRef.current;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = Math.round(
        startValue + (occupancyRate - startValue) * eased,
      );
      displayedRateRef.current = nextValue;
      setDisplayedRate(nextValue);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(rafId);
  }, [isVisible, occupancyRate, prefersReducedMotion]);

  const shownOccupancyRate = prefersReducedMotion
    ? occupancyRate
    : displayedRate;

  return (
    <section
      ref={sectionRef}
      id="koleksi-kamar"
      className="py-14 sm:py-16 lg:py-12 lg:min-h-[calc(100vh-74px)] flex flex-col justify-center bg-rindang-50 overflow-x-clip"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            className={`lg:col-span-5 relative bg-rindang-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl overflow-hidden flex flex-col justify-between transition-all duration-700 ease-out ${
              isVisible
                ? "opacity-100 translate-x-0"
                : "opacity-0 -translate-x-8"
            }`}
          >
            <img
              src="/images/logo-icon-transparent-gold.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-10 -bottom-10 w-56 opacity-[0.04]"
            />

            <div className="relative z-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-emas mb-2">
                KOLEKSI TIPE KAMAR
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-[1.15] tracking-tight">
                Pilihan Tipe Kamar Siap Huni
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm text-gray-300 leading-relaxed">
                Tiga kategori hunian terkurasi sesuai kebutuhan dan anggaran
                bulanan pekerja di Tarakan.
              </p>

              <div className="mt-5 space-y-2">
                {rooms.map((room, index) => {
                  const Icon = ROOM_ICONS[index % ROOM_ICONS.length];
                  const summaryText = `${room.total_units} unit · ${room.facilities.slice(0, 3).join(", ")}`;

                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => openDetail(room.id)}
                      className="w-full text-left rounded-2xl bg-transparent border border-transparent hover:bg-white/[0.08] hover:border-coklat-emas/35 hover:translate-x-1 px-3.5 py-3.5 flex items-center justify-between gap-3 transition-all duration-200 group cursor-pointer"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <Icon className="w-6 h-6 text-coklat-emas shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <div className="min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-white leading-snug group-hover:text-coklat-emas transition-colors duration-200">
                            {room.name} · {formatRupiah(room.monthly_price)}/bln
                          </h3>
                          <p className="text-[11px] text-gray-300 mt-0.5 truncate">
                            {summaryText}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-coklat-emas/75 group-hover:text-coklat-emas group-hover:translate-x-1 transition-all duration-200 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 mt-6">
              <Link
                to="/kamar"
                className="btn-shiny-brown group inline-flex items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-xs sm:text-sm font-semibold shadow gap-2 transition-transform duration-200 active:scale-[0.98]"
              >
                <span>Bandingkan Semua Tipe</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 relative flex flex-col gap-4">
            <div
              className={`group rounded-3xl overflow-hidden shadow-card flex-1 min-h-[220px] sm:min-h-[260px] bg-gray-100 transition-all duration-700 ease-out delay-150 ${
                isVisible
                  ? "opacity-100 translate-x-0"
                  : "opacity-0 translate-x-8"
              }`}
            >
              <img
                src="/images/eksterior-gedung-balkon-parkir-motor.jpg"
                alt="Eksterior bangunan dua lantai, balkon, dan area parkir motor Kos Rindang Tarakan"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`group rounded-3xl overflow-hidden shadow-card h-48 sm:h-52 bg-gray-100 transition-all duration-700 ease-out delay-300 ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-8"
                }`}
              >
                <img
                  src="/images/kamar-deluxe-interior.jpg"
                  alt="Interior kamar Deluxe Kos Rindang Tarakan"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <div
                className={`group rounded-3xl overflow-hidden shadow-card h-48 sm:h-52 bg-gray-100 transition-all duration-700 ease-out delay-[420ms] ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-8"
                }`}
              >
                <img
                  src="/images/kamar-exclusive-interior.jpg"
                  alt="Interior kamar Exclusive dengan dapur mini Kos Rindang Tarakan"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
            </div>

            <div
              className={`hidden sm:flex flex-col items-center justify-center text-center w-24 h-24 rounded-full bg-rindang-900 border-4 border-rindang-50 text-white shadow-xl absolute right-6 top-[56%] -translate-y-1/2 z-10 transition-all duration-500 ease-out delay-500 ${
                isVisible ? "opacity-100 scale-100" : "opacity-0 scale-75"
              }`}
            >
              <span className="font-display text-xl font-extrabold text-coklat-emas leading-none tabular-nums">
                {shownOccupancyRate}%
              </span>
              <span className="text-[10px] font-semibold text-gray-200 leading-tight mt-1">
                Tingkat
                <br />
                Hunian
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
