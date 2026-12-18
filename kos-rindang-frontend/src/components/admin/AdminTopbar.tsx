import {
  ChevronDown,
  ExternalLink,
  Loader2,
  LogOut,
  Menu,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SITE_CONFIG } from '../../config/siteConfig.ts'
import { useAuthStore } from '../../stores/useAuthStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'

interface AdminTopbarProps {
  onOpenMobileSidebar: () => void
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function AdminTopbar({ onOpenMobileSidebar }: AdminTopbarProps) {
  const navigate = useNavigate()
  const { user, isSubmitting, submitLogout } = useAuthStore()
  const showToast = useToastStore((state) => state.showToast)

  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isProfileOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsProfileOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isProfileOpen])

  const handleLogout = async () => {
    setIsProfileOpen(false)
    try {
      await submitLogout()
      showToast('Anda berhasil keluar dari Panel Admin.')
    } catch {
      showToast(
        'Gagal memutus sesi di server, namun akses panel lokal telah ditutup.',
        'error',
      )
    }
    navigate('/login', { replace: true })
  }

  const displayName = user?.name || 'Admin Kos Rindang'
  const displayEmail = user?.email || 'admin@kosrindang.id'
  const displayRole =
    !user?.role || user.role.toUpperCase() === 'ADMIN'
      ? 'Administrator'
      : user.role

  return (
    <header className="sticky top-0 z-30 h-16 bg-rindang-900 text-white border-b border-white/10">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-2 rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Buka Navigasi Admin"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/admin" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src="/images/logo-icon-transparent-gold.png"
              alt={`Logo ${SITE_CONFIG.fullBrandName}`}
              className="h-8 sm:h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <div className="flex items-center gap-2">
              <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {SITE_CONFIG.brandName}
              </span>
              <span className="hidden sm:inline-flex items-center pl-2.5 border-l border-white/20 text-coklat-emas text-[11px] font-bold uppercase tracking-wider">
                Admin Kos
              </span>
            </div>
          </Link>
        </div>

        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={isProfileOpen}
            className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 transition-colors cursor-pointer"
          >
            {user?.image ? (
              <img
                src={user.image}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-coklat-emas/40"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-coklat-muda text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                {getInitials(displayName)}
              </span>
            )}
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold text-white max-w-[140px] truncate">
                {displayName}
              </p>
              <p className="text-[10px] text-coklat-emas font-medium">
                {displayRole}
              </p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-coklat-emas transition-transform duration-200 ${
                isProfileOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 bg-white text-ink rounded-2xl shadow-2xl border border-rindang-900/10 overflow-hidden z-50"
            >
              <div className="p-4 bg-rindang-50 border-b border-rindang-900/10">
                <div className="flex items-center gap-3">
                  {user?.image ? (
                    <img
                      src={user.image}
                      alt={displayName}
                      className="w-10 h-10 rounded-full object-cover shrink-0 border border-rindang-900/15"
                    />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-rindang-900 text-coklat-emas font-display font-extrabold text-sm flex items-center justify-center shrink-0">
                      {getInitials(displayName)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-rindang-900 truncate">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {displayEmail}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] font-bold text-rindang-700">
                  Role: {displayRole}
                </p>
              </div>

              <div className="p-2 space-y-1">
                <Link
                  to="/"
                  role="menuitem"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-rindang-900 hover:bg-rindang-50 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-ink-muted" />
                  <span>Lihat Website Publik</span>
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  disabled={isSubmitting}
                  onClick={() => void handleLogout()}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogOut className="w-4 h-4" />
                  )}
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
