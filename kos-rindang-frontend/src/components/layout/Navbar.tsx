import {
  BedDouble,
  Calculator,
  Compass,
  Home,
  LogIn,
  Menu,
  SearchCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { SITE_CONFIG } from "../../config/siteConfig.ts";
import { useAuthStore } from "../../stores/useAuthStore.ts";
import { useBookingStore } from "../../stores/useBookingStore.ts";
import { ShinyButton } from "../ui/ShinyButton.tsx";
import { MobileNavDrawer, type PublicNavItem } from "./MobileNavDrawer.tsx";

const NAV_ITEMS: readonly PublicNavItem[] = [
  { to: "/", label: "Beranda", mobileLabel: "Beranda", icon: Home },
  {
    to: "/kamar",
    label: "Kamar",
    mobileLabel: "Kamar & Fasilitas",
    icon: BedDouble,
  },
  {
    to: "/rekomendasi",
    label: "Rekomendasi",
    mobileLabel: "Rekomendasi Kamar",
    icon: Compass,
  },
  {
    to: "/kalkulator",
    label: "Kalkulator",
    mobileLabel: "Kalkulator Biaya",
    icon: Calculator,
  },
  {
    to: "/lacak-booking",
    label: "Lacak Booking",
    mobileLabel: "Lacak Booking & Ulasan",
    icon: SearchCheck,
  },
];

export function Navbar() {
  const { pathname } = useLocation();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const isMobileOpen = openForPath === pathname;
  const openBooking = useBookingStore((state) => state.openBooking);
  const { isAuthenticated, user } = useAuthStore();
  const isAdminUser = isAuthenticated && user?.role === "ADMIN";

  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const [indicator, setIndicator] = useState({
    left: 0,
    width: 0,
    visible: false,
    animate: false,
  });

  const openMobile = () => setOpenForPath(pathname);
  const closeMobile = () => setOpenForPath(null);

  useEffect(() => {
    let rafId = 0;

    const updateIndicator = (allowAnimate: boolean) => {
      const activeIndex = NAV_ITEMS.findIndex((item) =>
        item.to === "/"
          ? pathname === "/"
          : pathname === item.to || pathname.startsWith(`${item.to}/`),
      );
      const activeEl = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;

      if (!activeEl || activeEl.offsetWidth === 0) {
        setIndicator((prev) =>
          prev.visible ? { ...prev, visible: false } : prev,
        );
        return;
      }

      setIndicator((prev) => ({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        visible: true,
        animate: allowAnimate && prev.visible,
      }));

      if (!allowAnimate) {
        rafId = window.requestAnimationFrame(() => {
          setIndicator((prev) =>
            prev.visible ? { ...prev, animate: true } : prev,
          );
        });
      }
    };

    updateIndicator(true);

    const armId = window.requestAnimationFrame(() => {
      setIndicator((prev) =>
        prev.visible && !prev.animate ? { ...prev, animate: true } : prev,
      );
    });

    const handleResize = () => updateIndicator(false);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(armId);
    };
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-rindang-900 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18.5 gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => (isMobileOpen ? closeMobile() : openMobile())}
                className="lg:hidden p-2 rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                aria-label={isMobileOpen ? "Tutup Menu" : "Buka Menu"}
                aria-expanded={isMobileOpen}
              >
                <Menu className="w-5 h-5" />
              </button>

              <Link
                to="/"
                onClick={closeMobile}
                className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0 group"
              >
                <img
                  src="/images/logo-icon-transparent-gold.png"
                  alt={`Logo ${SITE_CONFIG.fullBrandName}`}
                  className="h-8 sm:h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                />
                <span className="block font-display text-[17px] sm:text-2xl font-extrabold tracking-tight text-white whitespace-nowrap">
                  {SITE_CONFIG.brandName}
                </span>
              </Link>
            </div>

            <nav
              className="relative hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] font-medium text-gray-300 whitespace-nowrap"
              aria-label="Navigasi Utama"
            >
              {NAV_ITEMS.map((item, index) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  className={({ isActive }) =>
                    `py-1.5 transition-colors duration-200 ${
                      isActive
                        ? "text-coklat-emas font-semibold"
                        : "hover:text-white"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              {/* Garis bawah emas yang bergeser mulus */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-coklat-emas ${
                  indicator.animate
                    ? "transition-[transform,width,opacity] duration-300 ease-out"
                    : ""
                }`}
                style={{
                  transform: `translateX(${indicator.left}px)`,
                  width: `${indicator.width}px`,
                  opacity: indicator.visible ? 1 : 0,
                }}
              />
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              {isAdminUser ? (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center rounded-lg px-3.5 py-2 text-xs font-semibold text-coklat-emas border border-coklat-emas/40 hover:bg-white/10 transition-colors"
                >
                  <span>Panel Admin</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white/90 border border-white/20 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Masuk</span>
                </Link>
              )}

              <ShinyButton
                size="md"
                className="px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm"
                onClick={() => openBooking()}
              >
                Booking Mandiri
              </ShinyButton>
            </div>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        isOpen={isMobileOpen}
        onClose={closeMobile}
        items={NAV_ITEMS}
        isAdminUser={isAdminUser}
        onOpenBooking={() => openBooking()}
      />
    </>
  );
}
