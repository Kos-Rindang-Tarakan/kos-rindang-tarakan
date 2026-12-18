import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ChatWidget } from '../components/chat/ChatWidget.tsx'
import { Footer } from '../components/layout/Footer.tsx'
import { Navbar } from '../components/layout/Navbar.tsx'
import { ScrollToTop } from '../components/layout/ScrollToTop.tsx'
import { BookingModal } from '../components/modals/BookingModal.tsx'
import { RoomDetailModal } from '../components/modals/RoomDetailModal.tsx'
import { Toast } from '../components/ui/Toast.tsx'
import { useAuthStore } from '../stores/useAuthStore.ts'
import { useRoomStore } from '../stores/useRoomStore.ts'
import { useRouteSeo } from '../utils/useRouteSeo.ts'

const ROUTE_ORDER = [
  '/',
  '/kamar',
  '/rekomendasi',
  '/kalkulator',
  '/lacak-booking',
] as const

function getRouteIndex(pathname: string) {
  return ROUTE_ORDER.findIndex((route) =>
    route === '/'
      ? pathname === '/'
      : pathname === route || pathname.startsWith(`${route}/`)
  )
}

export function PublicLayout() {
  useRouteSeo()
  const { pathname } = useLocation()
  const fetchRooms = useRoomStore((state) => state.fetchRooms)
  const fetchAddons = useRoomStore((state) => state.fetchAddons)
  const { hasCheckedSession, checkSession } = useAuthStore()

  const [transition, setTransition] = useState({
    pathname,
    direction: 'right' as 'left' | 'right',
    hasNavigated: false,
  })

  if (transition.pathname !== pathname) {
    const prevIdx = getRouteIndex(transition.pathname)
    const nextIdx = getRouteIndex(pathname)
    setTransition({
      pathname,
      direction:
        prevIdx !== -1 && nextIdx !== -1 && nextIdx < prevIdx ? 'left' : 'right',
      hasNavigated: true,
    })
  }

  useEffect(() => {
    void fetchRooms();
    void fetchAddons();
  }, [fetchRooms, fetchAddons]);

  useEffect(() => {
    if (!hasCheckedSession) {
      void checkSession();
    }
  }, [hasCheckedSession, checkSession]);

  const pageAnimClass = !transition.hasNavigated
    ? ""
    : transition.direction === "left"
      ? "animate-page-from-left"
      : "animate-page-from-right";

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1 overflow-x-hidden">
        <div key={pathname} className={pageAnimClass}>
          <Outlet />
        </div>
      </main>
      <Footer />
      <RoomDetailModal />
      <BookingModal />
      <ChatWidget />
      <Toast />
    </div>
  );
}
