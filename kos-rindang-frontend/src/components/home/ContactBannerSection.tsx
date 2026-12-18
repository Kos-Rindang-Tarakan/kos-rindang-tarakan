import {
  ArrowRight,
  Calendar,
  Copy,
  ExternalLink,
  Link2,
  MapPin,
  MessageCircle,
  Phone,
  Search,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { SITE_CONFIG } from "../../config/siteConfig.ts";
import { useBookingStore } from "../../stores/useBookingStore.ts";
import { useToastStore } from "../../stores/useToastStore.ts";
import { copyToClipboard } from "../../utils/formatters.ts";

export function ContactBannerSection() {
  const openBooking = useBookingStore((state) => state.openBooking);
  const showToast = useToastStore((state) => state.showToast);

  const [waMessage, setWaMessage] = useState(
    "Halo Admin Kos Rindang, saya mau tanya ketersediaan kamar...",
  );
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [highlightWaCard, setHighlightWaCard] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const waCardRef = useRef<HTMLDivElement | null>(null);

  const openWhatsApp = (messageText = waMessage) => {
    const clean =
      messageText.trim() ||
      "Halo Admin Kos Rindang Tarakan, saya ingin menanyakan info kamar yang tersedia.";
    window.open(
      `https://wa.me/${SITE_CONFIG.adminWaNumber}?text=${encodeURIComponent(clean)}`,
      "_blank",
      "noopener,noreferrer",
    );
    showToast("Membuka WhatsApp Admin Kos Rindang...");
  };

  const handleSubmitWa = (event: FormEvent) => {
    event.preventDefault();
    openWhatsApp();
  };

  const handleCopyPhone = async () => {
    await copyToClipboard(SITE_CONFIG.adminWaDisplay);
    setPhoneCopied(true);
    showToast(`Nomor WhatsApp ${SITE_CONFIG.adminWaDisplay} disalin!`);
    window.setTimeout(() => setPhoneCopied(false), 2000);
  };

  const handleCopyMapsLink = async () => {
    await copyToClipboard(SITE_CONFIG.googleMapsUrl);
    showToast("Tautan Google Maps Kos Rindang disalin!");
  };

  const handleScheduleSurvey = () => {
    const template =
      "Halo Admin Kos Rindang, saya ingin menjadwalkan survei lokasi ke Kos Rindang Tarakan...";
    setWaMessage(template);
    setHighlightWaCard(true);
    waCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 200);
    window.setTimeout(() => setHighlightWaCard(false), 1800);
    showToast("Template jadwal survei siap dikirim via WA");
  };

  return (
    <section
      id="kontak"
      aria-label="Reservasi Mandiri dan Lokasi Properti Kos Rindang Tarakan"
      className="relative w-full overflow-hidden bg-[#032a22] text-white border-t border-white/10 lg:min-h-[calc(100vh-74px)] flex flex-col justify-center"
    >
      <img
        src="/images/eksterior-fasad-unit-teras-dua-lantai.jpg"
        alt="Fasad bangunan dua dan tiga lantai Kos Rindang Tarakan"
        className="absolute inset-0 w-full h-full object-cover object-top-right sm:object-center scale-[1.01] select-none pointer-events-none"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[linear-gradient(180deg,rgba(3,40,32,0.94)_0%,rgba(3,40,32,0.86)_50%,rgba(3,40,32,0.58)_78%,rgba(3,40,32,0.78)_100%)] lg:bg-[linear-gradient(98deg,#032820_0%,#032820_38%,rgba(3,40,32,0.92)_52%,rgba(4,46,37,0.62)_68%,rgba(4,46,37,0.18)_86%,rgba(4,46,37,0.05)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-[#021d17]/70 via-transparent to-transparent pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-8 lg:gap-10">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="text-[#efd07c] uppercase tracking-[0.16em] text-[11px] sm:text-xs font-semibold">
                RESERVASI MANDIRI · LOKASI PROPERTI
              </p>

              <h2 className="font-display font-extrabold text-3xl sm:text-4xl xl:text-[44px] leading-[1.12] tracking-tight text-white max-w-2xl">
                Amankan Kamar Pilihan Sebelum Terisi
              </h2>

              <p className="text-emerald-50/85 text-sm sm:text-[15px] leading-relaxed max-w-xl">
                Pilih tipe kamar kosong, kunci jadwal masuk Anda sementara
                waktu, lalu konfirmasikan langsung ke Admin atau survei ke
                lokasi Kos Rindang.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => openBooking()}
                  className="group inline-flex items-center justify-center gap-2.5 bg-[#efd07c] hover:bg-[#f5dc95] hover:-translate-y-1 hover:scale-[1.04] hover:shadow-[0_16px_32px_rgba(239,208,124,0.38)] active:scale-[0.97] active:translate-y-0 text-[#042b23] font-bold text-xs sm:text-sm px-6 py-3.5 rounded-full shadow-[0_10px_25px_rgba(239,208,124,0.22)] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] cursor-pointer"
                >
                  <span>Booking Mandiri</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                </button>

                <Link
                  to="/lacak-booking"
                  className="group inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 hover:border-white/45 hover:-translate-y-1 hover:scale-[1.04] hover:shadow-[0_14px_28px_rgba(0,0,0,0.32)] active:scale-[0.97] active:translate-y-0 border border-white/25 text-white font-semibold text-xs sm:text-sm px-6 py-3.5 rounded-full backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                >
                  <Search className="w-4 h-4 text-[#efd07c] shrink-0 transition-transform duration-300 group-hover:scale-110" />
                  <span>Lacak Status Booking</span>
                </Link>
              </div>
            </div>

            <div className="bg-[#02201a]/75 backdrop-blur-md border border-white/15 rounded-2xl p-5 sm:p-6 space-y-4 max-w-2xl">
              <p className="text-[#efd07c] uppercase tracking-[0.14em] text-[11px] font-semibold">
                TEMUKAN KOS RINDANG DI GOOGLE MAPS
              </p>

              <p className="text-emerald-50/80 text-xs sm:text-[13.5px] leading-relaxed">
                Terdaftar resmi di Google Maps sehingga mudah dijadikan patokan
                saat survei lokasi maupun akses kerja harian di Tarakan.
              </p>

              <div className="pt-2 border-t border-white/10">
                <p className="font-display font-bold text-white text-sm sm:text-[15px] tracking-wide">
                  KOS RINDANG · {SITE_CONFIG.city}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={SITE_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 bg-white text-[#042b23] hover:bg-emerald-50 hover:-translate-y-1 hover:scale-[1.04] hover:shadow-[0_12px_24px_rgba(0,0,0,0.28)] active:scale-[0.97] active:translate-y-0 font-semibold text-xs sm:text-[13px] px-4 py-2.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#042b23] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  <span>Buka di Google Maps</span>
                </a>

                <button
                  type="button"
                  onClick={handleScheduleSurvey}
                  className="group inline-flex items-center gap-2 bg-[#efd07c]/15 hover:bg-[#efd07c]/25 hover:border-[#efd07c]/70 hover:-translate-y-1 hover:scale-[1.04] hover:shadow-[0_12px_24px_rgba(239,208,124,0.2)] active:scale-[0.97] active:translate-y-0 border border-[#efd07c]/40 text-[#efd07c] font-semibold text-xs sm:text-[13px] px-4 py-2.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 transition-transform duration-300 group-hover:scale-110" />
                  <span>Jadwalkan Survei</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 self-end lg:pt-12 w-full">
            <div
              ref={waCardRef}
              className={`bg-white rounded-[22px] p-6 sm:p-7 shadow-[0_24px_55px_rgba(2,28,22,0.4)] text-[#0d2821] transition-all duration-300 ${
                highlightWaCard ? "ring-[3px] ring-[#efd07c]" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-emerald-950/10">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-rindang-900 flex items-center justify-center p-2 shrink-0 shadow-sm">
                    <img
                      src="/images/logo-icon-transparent-gold.png"
                      alt={`Logo ${SITE_CONFIG.fullBrandName}`}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-base sm:text-[17px] text-[#0d2821] truncate">
                        WhatsApp Admin
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Online
                      </span>
                    </div>
                    <p className="text-xs text-[#0d2821]/70 font-medium truncate">
                      WhatsApp Survei &amp; Info Resmi
                    </p>
                    <p className="text-[11px] text-[#0d2821]/50 truncate">
                      {SITE_CONFIG.fullBrandName}
                    </p>
                  </div>
                </div>
              </div>

              <div className="py-4 space-y-3 border-b border-emerald-950/10">
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={`https://wa.me/${SITE_CONFIG.adminWaNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 min-w-0 group"
                  >
                    <span className="w-8 h-8 rounded-full bg-[#032a22]/10 text-[#032a22] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </span>
                    <span className="font-display font-bold tracking-tight text-base sm:text-lg text-[#0d2821] group-hover:text-coklat-tua transition-colors truncate">
                      {SITE_CONFIG.adminWaDisplay}
                    </span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#032a22] bg-[#f1f5f3] hover:bg-[#e4ece8] hover:-translate-y-0.5 hover:scale-105 hover:shadow-md active:scale-95 active:translate-y-0 px-3 py-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{phoneCopied ? "Tersalin" : "Salin"}</span>
                  </button>
                </div>

                <a
                  href={SITE_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 group"
                >
                  <span className="w-8 h-8 rounded-full bg-[#032a22]/10 text-[#032a22] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <span className="text-xs sm:text-[13px] text-[#0d2821]/80 group-hover:text-coklat-tua font-medium leading-snug transition-colors">
                    {SITE_CONFIG.city} ·{" "}
                    <span className="underline">Lihat di Google Maps</span>
                  </span>
                </a>
              </div>

              <form onSubmit={handleSubmitWa} className="pt-4 space-y-3">
                <label
                  htmlFor="waQuickMessage"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-900/60"
                >
                  Kirim Pesan via WhatsApp
                </label>

                <textarea
                  ref={textareaRef}
                  id="waQuickMessage"
                  rows={3}
                  value={waMessage}
                  onChange={(event) => setWaMessage(event.target.value)}
                  placeholder="Halo Admin Kos Rindang, saya mau tanya ketersediaan kamar..."
                  className="w-full rounded-xl border border-emerald-950/15 bg-[#f7f9f8] focus:bg-white focus:border-[#032a22] focus:ring-2 focus:ring-[#032a22]/15 outline-none p-3.5 text-xs sm:text-[13.5px] text-[#0d2821] placeholder:text-gray-400 leading-relaxed resize-none transition"
                />

                <button
                  type="submit"
                  className="group w-full inline-flex items-center justify-center gap-2.5 bg-[#032a22] hover:bg-[#053e32] hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_16px_32px_rgba(3,42,34,0.34)] active:scale-[0.98] active:translate-y-0 text-white font-semibold text-sm py-3.5 px-5 rounded-full shadow-[0_10px_24px_rgba(3,42,34,0.22)] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-[#efd07c] shrink-0 transition-transform duration-300 group-hover:scale-110" />
                  <span>Kirim Pesan via WA</span>
                </button>
              </form>

              <div className="pt-5 mt-5 border-t border-emerald-950/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openWhatsApp()}
                    title="Chat WhatsApp Cepat"
                    aria-label="Chat WhatsApp Cepat"
                    className="w-9 h-9 rounded-full bg-[#0d2821] hover:bg-[#054537] hover:-translate-y-1 hover:scale-110 hover:shadow-[0_10px_20px_rgba(3,42,34,0.3)] active:scale-95 active:translate-y-0 text-white flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>

                  <a
                    href={SITE_CONFIG.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka Lokasi di Google Maps"
                    aria-label="Buka Lokasi di Google Maps"
                    className="w-9 h-9 rounded-full bg-[#0d2821] hover:bg-[#054537] hover:-translate-y-1 hover:scale-110 hover:shadow-[0_10px_20px_rgba(3,42,34,0.3)] active:scale-95 active:translate-y-0 text-white flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  >
                    <MapPin className="w-4 h-4" />
                  </a>

                  <a
                    href={`tel:+${SITE_CONFIG.adminWaNumber}`}
                    title="Telepon Admin Kos Rindang"
                    aria-label="Telepon Admin Kos Rindang"
                    className="w-9 h-9 rounded-full bg-[#0d2821] hover:bg-[#054537] hover:-translate-y-1 hover:scale-110 hover:shadow-[0_10px_20px_rgba(3,42,34,0.3)] active:scale-95 active:translate-y-0 text-white flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  >
                    <Phone className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyMapsLink}
                    title="Salin Tautan Google Maps"
                    aria-label="Salin Tautan Google Maps"
                    className="w-9 h-9 rounded-full bg-[#0d2821] hover:bg-[#054537] hover:-translate-y-1 hover:scale-110 hover:shadow-[0_10px_20px_rgba(3,42,34,0.3)] active:scale-95 active:translate-y-0 text-white flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] cursor-pointer"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                </div>

                <span className="text-[11px] font-medium text-[#0d2821]/50 hidden sm:inline">
                  Respon cepat via WA
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
