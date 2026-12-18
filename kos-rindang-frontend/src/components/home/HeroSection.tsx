import {
  ArrowUpRight,
  Building2,
  Home,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { SITE_CONFIG } from "../../config/siteConfig.ts";
import { useRoomStore } from "../../stores/useRoomStore.ts";

const HERO_LINE_1 = "Temukan Kamar";
const HERO_LINE_2 = "Kos Impian Anda";
const HERO_LINE_3 = "Hari Ini";

const HIGHLIGHT_DELAY_CLASSES = [
  "[animation-delay:600ms]",
  "[animation-delay:670ms]",
  "[animation-delay:740ms]",
  "[animation-delay:810ms]",
] as const;

export function HeroSection() {
  const navigate = useNavigate();
  const rooms = useRoomStore((state) => state.rooms);

  const [budget, setBudget] = useState("all");
  const [roomType, setRoomType] = useState("all");
  const [pref, setPref] = useState("all");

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
  const occupiedCount = Math.max(
    0,
    totalUnits - totalAvailable - totalSoftHold,
  );
  const heroHighlights = [
    {
      icon: Building2,
      title: `${totalUnits} Unit Kamar`,
      subtitle: `${rooms.length || 3} pilihan tipe bulanan`,
    },
    {
      icon: Users,
      title: `${SITE_CONFIG.activeTenantsCount} Penghuni Aktif`,
      subtitle: `${occupiedCount} dari ${totalUnits} kamar terisi`,
    },
    {
      icon: ShieldCheck,
      title: "Keamanan 24 Jam",
      subtitle: "CCTV aktif & area parkir",
    },
    {
      icon: Lock,
      title: "Kunci Jadwal Aman",
      subtitle: "Reservasi bebas pesan ganda",
    },
  ];

  const handleQuickSearch = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (budget !== "all") params.set("budget", budget);
    if (roomType !== "all") params.set("type", roomType);
    if (pref !== "all") params.set("pref", pref);
    const query = params.toString();
    navigate(`/kamar${query ? `?${query}` : ""}`);
  };

  return (
    <section
      id="beranda"
      className="relative bg-rindang-900 text-white overflow-hidden min-h-[calc(100dvh-75px)] flex flex-col justify-between"
    >
      <svg
        width="0"
        height="0"
        className="absolute pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="heroWaveMask" clipPathUnits="objectBoundingBox">
            <path d="M 0.18 0 C 0.12 0.07, 0.10 0.15, 0.12 0.24 C 0.15 0.38, 0.22 0.57, 0.30 0.72 C 0.37 0.83, 0.62 0.86, 1 0.90 L 1 0 Z" />
          </clipPath>
        </defs>
      </svg>

      <div className="relative flex-1 flex items-center">
        <div
          className="lg:hidden absolute inset-0 pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute inset-0 opacity-[0.36] mix-blend-luminosity">
            <img
              src="/images/fasad-utama-kompleks-kos-rindang.jpg"
              alt=""
              className="w-full h-full object-cover object-[64%_42%] hero-photo-settle"
            />
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_84%_24%,rgba(56,179,149,0.22)_0%,rgba(27,107,78,0.08)_44%,transparent_72%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,48,34,0.88)_0%,rgba(9,48,34,0.68)_36%,rgba(9,48,34,0.46)_64%,rgba(9,48,34,0.92)_100%)]" />
        </div>

        <div className="hidden lg:block absolute inset-y-0 right-0 w-[58%] pointer-events-none select-none z-1">
          <svg
            className="absolute inset-0 w-full h-full block hero-ribbon-breathe"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="heroOuterShadowWave"
                x1="0%"
                y1="0%"
                x2="70%"
                y2="85%"
              >
                <stop offset="0%" stopColor="#114d37" stopOpacity="0.52" />
                <stop offset="45%" stopColor="#0d3d2c" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#093022" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id="heroMintRibbonGrad"
                x1="8%"
                y1="4%"
                x2="45%"
                y2="70%"
              >
                <stop offset="0%" stopColor="#114d37" stopOpacity="0.92" />
                <stop offset="28%" stopColor="#38b395" stopOpacity="0.96" />
                <stop offset="58%" stopColor="#1b6b4e" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#093022" stopOpacity="0.38" />
              </linearGradient>
            </defs>

            <path
              d="M 10 0 C 1 11, -1 22, 4 36 C 10 51, 20 65, 29 76 C 37 86, 62 89, 100 92 L 100 0 Z"
              fill="url(#heroOuterShadowWave)"
            />
            <path
              d="M 14 0 C 5 9, 2 19, 6 31 C 11 45, 20 60, 29 73 C 36 83, 62 87, 100 91 L 100 0 Z"
              fill="url(#heroMintRibbonGrad)"
            />
          </svg>

          <div className="hero-wave-clip absolute inset-0 overflow-hidden bg-rindang-800">
            <img
              src="/images/fasad-utama-kompleks-kos-rindang.jpg"
              alt="Fasad utama kompleks hunian asri Kos Rindang Tarakan"
              className="w-full h-full object-cover object-center hero-photo-settle"
            />
            <div
              className="hero-photo-vignette absolute inset-0 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <svg
            className="absolute inset-0 w-full h-full block hero-glass-breathe"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="heroFrontGlassRibbon"
                x1="20%"
                y1="50%"
                x2="95%"
                y2="95%"
              >
                <stop offset="0%" stopColor="#3ab597" stopOpacity="0" />
                <stop offset="30%" stopColor="#2ea388" stopOpacity="0.42" />
                <stop offset="72%" stopColor="#1b6b4e" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#2ea388" stopOpacity="0.32" />
              </linearGradient>
            </defs>
            <path
              d="M 21 53 C 24 63, 27 71, 29 74 C 36 85, 62 88, 100 92.5 L 100 90 C 62 86, 37 83, 30 72 C 25 63, 23 58, 21 53 Z"
              fill="url(#heroFrontGlassRibbon)"
            />
          </svg>
        </div>

        <div className="hidden lg:block absolute bottom-26 right-8 xl:right-12 z-20 hero-badge-pop [animation-delay:660ms]">
          <a
            href={SITE_CONFIG.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex bg-rindang-950/90 hover:bg-rindang-900 backdrop-blur-md border border-white/65 hover:border-coklat-emas text-white px-4.5 py-2.5 rounded-full shadow-xl items-center gap-2 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer group"
            title="Buka lokasi Kos Rindang di Google Maps"
          >
            <MapPin className="w-4 h-4 text-coklat-emas shrink-0" />
            <span className="text-xs font-bold tracking-wide group-hover:text-coklat-emas transition-colors">
              Tarakan, Kaltara
            </span>
            <ArrowUpRight className="w-4 h-4 text-coklat-emas/80 group-hover:text-coklat-emas group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
          </a>
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 lg:py-12">
          <div className="max-w-xl lg:max-w-147.5">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-coklat-emas mb-3 hero-fade-rise [animation-delay:60ms]">
              {SITE_CONFIG.tagline.toUpperCase()}
            </p>

            <h1 className="relative font-display text-4xl sm:text-5xl lg:text-[58px] font-extrabold leading-[1.06] tracking-tight text-white">
              <span className="hero-mask-line">
                <span className="hero-mask-rise [animation-delay:120ms]">
                  {HERO_LINE_1}
                </span>
              </span>
              <span className="hero-mask-line">
                <span className="hero-gold-shimmer">{HERO_LINE_2}</span>
              </span>
              <span className="hero-mask-line">
                <span className="hero-mask-rise [animation-delay:340ms]">
                  {HERO_LINE_3}
                </span>
              </span>
            </h1>

            <p className="mt-4 text-sm sm:text-base text-gray-200 leading-relaxed max-w-md hero-fade-rise [animation-delay:420ms]">
              Hunian bulanan yang tenang, bersih, dan tertata untuk pekerja
              kantoran di Tarakan. Cek kamar kosong langsung dan amankan unit
              pilihan Anda.
            </p>

            <div className="mt-5 lg:hidden inline-block hero-badge-pop [animation-delay:480ms]">
              <a
                href={SITE_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka lokasi Kos Rindang di Google Maps"
                className="inline-flex items-center gap-2 bg-rindang-950/90 hover:bg-rindang-900 backdrop-blur-md border border-white/60 hover:border-coklat-emas text-white px-4 py-2 rounded-full transition-colors group"
              >
                <MapPin className="w-3.5 h-3.5 text-coklat-emas shrink-0" />
                <span className="text-xs font-bold group-hover:text-coklat-emas transition-colors">
                  Tarakan, Kaltara
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-coklat-emas shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>

            <form
              onSubmit={handleQuickSearch}
              className="relative z-20 mt-6 lg:mt-8 bg-white text-rindang-900 rounded-2xl md:rounded-full p-3 md:p-2 shadow-pill grid grid-cols-1 sm:grid-cols-3 md:flex md:items-center gap-2.5 md:gap-1 max-w-2xl hero-pill-rise [animation-delay:520ms]"
            >
              <div className="flex items-center gap-2.5 px-3 py-2 md:py-1.5 md:border-r md:border-gray-200 flex-1 min-w-0 bg-rindang-50 md:bg-transparent rounded-xl md:rounded-none">
                <Wallet className="w-4 h-4 text-coklat-tua shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="heroQuickBudget"
                    className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400"
                  >
                    Anggaran
                  </label>
                  <select
                    id="heroQuickBudget"
                    value={budget}
                    onChange={(event) => setBudget(event.target.value)}
                    className="w-full bg-transparent text-xs font-bold text-rindang-900 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Semua Harga</option>
                    <option value="800000">≤ Rp 800 rb</option>
                    <option value="1500000">≤ Rp 1,5 jt</option>
                    <option value="2500000">≤ Rp 2,5 jt</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 md:py-1.5 md:border-r md:border-gray-200 flex-1 min-w-0 bg-rindang-50 md:bg-transparent rounded-xl md:rounded-none">
                <Home className="w-4 h-4 text-coklat-tua shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="heroQuickType"
                    className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400"
                  >
                    Tipe Kamar
                  </label>
                  <select
                    id="heroQuickType"
                    value={roomType}
                    onChange={(event) => setRoomType(event.target.value)}
                    className="w-full bg-transparent text-xs font-bold text-rindang-900 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Semua Tipe</option>
                    {rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 md:py-1.5 flex-1 min-w-0 bg-rindang-50 md:bg-transparent rounded-xl md:rounded-none">
                <SlidersHorizontal className="w-4 h-4 text-coklat-tua shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="heroQuickPref"
                    className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400"
                  >
                    Prioritas
                  </label>
                  <select
                    id="heroQuickPref"
                    value={pref}
                    onChange={(event) => setPref(event.target.value)}
                    className="w-full bg-transparent text-xs font-bold text-rindang-900 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Semua Fasilitas</option>
                    <option value="ac_wifi">AC &amp; WiFi</option>
                    <option value="dapur_kulkas">Dapur &amp; Kulkas</option>
                    <option value="hemat_listrik">Listrik Gratis</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="group bg-coklat-muda hover:bg-coklat-hover active:scale-[0.98] text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-coklat-muda/50 sm:col-span-3 md:w-12 md:h-12 py-3 md:py-0 rounded-xl md:rounded-full flex items-center justify-center gap-2 shrink-0 shadow-md cursor-pointer"
                aria-label="Cari Kamar"
              >
                <Search className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
                <span className="md:hidden text-xs font-bold">Cari Kamar</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="relative z-10 border-t border-white/10 bg-rindang-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-4 sm:gap-6">
          {heroHighlights.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`group flex items-start lg:items-center gap-2 sm:gap-3.5 hero-fade-rise ${HIGHLIGHT_DELAY_CLASSES[index] ?? ""}`}
              >
                <Icon className="w-4.5 h-4.5 sm:w-5 sm:h-5 lg:w-6 lg:h-6 mt-0.5 lg:mt-0 text-coklat-emas shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white leading-snug lg:truncate">
                    {item.title}
                  </p>
                  <p className="text-[10.5px] sm:text-[11px] text-gray-300 leading-snug lg:truncate">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
