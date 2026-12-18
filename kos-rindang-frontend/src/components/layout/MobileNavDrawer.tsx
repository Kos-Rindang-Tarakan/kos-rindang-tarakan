import { LayoutDashboard, LogIn, X, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { SITE_CONFIG } from '../../config/siteConfig.ts'
import { ShinyButton } from '../ui/ShinyButton.tsx'

export interface PublicNavItem {
  to: string
  label: string
  mobileLabel: string
  icon: LucideIcon
}

interface MobileNavDrawerProps {
  isOpen: boolean
  onClose: () => void
  items: readonly PublicNavItem[]
  isAdminUser: boolean
  onOpenBooking: () => void
}

const NAV_LINK_BASE =
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all'
const NAV_LINK_ACTIVE =
  'bg-rindang-800 text-coklat-emas shadow-sm border border-coklat-emas/25'
const NAV_LINK_IDLE =
  'text-gray-300 hover:bg-white/[0.07] hover:text-white border border-transparent'

/**
 * Sidebar drawer mobile untuk navigasi publik yang selaras dengan AdminSidebar.
 */
export function MobileNavDrawer({
  isOpen,
  onClose,
  items,
  isAdminUser,
  onOpenBooking,
}: MobileNavDrawerProps) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleOpenBooking = () => {
    onClose()
    onOpenBooking()
  }

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Navigasi Utama Mobile"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-rindang-950/70 backdrop-blur-xs animate-drawer-backdrop"
      />

      <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-rindang-950 text-white flex flex-col shadow-2xl border-r border-white/10 animate-drawer-from-left">
        <div className="h-18.5 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 min-w-0"
          >
            <img
              src="/images/logo-icon-transparent-gold.png"
              alt={`Logo ${SITE_CONFIG.fullBrandName}`}
              className="h-8 w-auto object-contain shrink-0"
            />
            <span className="font-display text-lg font-extrabold text-white truncate">
              {SITE_CONFIG.brandName}
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
          aria-label="Menu Publik"
        >
          <div className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-coklat-emas/75">
              Menu Utama
            </p>
            <div className="space-y-1">
              {items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `${NAV_LINK_BASE} ${isActive ? NAV_LINK_ACTIVE : NAV_LINK_IDLE}`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.mobileLabel}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-coklat-emas/75">
              Akun &amp; Akses
            </p>
            <div className="space-y-1">
              <NavLink
                to={isAdminUser ? '/admin' : '/login'}
                onClick={onClose}
                className={({ isActive }) =>
                  `${NAV_LINK_BASE} ${isActive ? NAV_LINK_ACTIVE : NAV_LINK_IDLE}`
                }
              >
                {isAdminUser ? (
                  <>
                    <LayoutDashboard className="w-4 h-4 shrink-0 text-coklat-emas" />
                    <span>Panel Admin</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 shrink-0 text-coklat-emas" />
                    <span>Masuk</span>
                  </>
                )}
              </NavLink>
            </div>
          </div>
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          <ShinyButton
            size="md"
            className="w-full justify-center"
            onClick={handleOpenBooking}
          >
            Booking Mandiri
          </ShinyButton>
        </div>
      </aside>
    </div>
  )
}
