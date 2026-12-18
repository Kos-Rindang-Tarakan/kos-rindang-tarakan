import {
  BedDouble,
  CalendarCheck2,
  LayoutDashboard,
  MessageSquareWarning,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Star,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAdminOperationsStore } from '../../stores/admin/useAdminOperationsStore.ts'

interface AdminSidebarProps {
  isCollapsed: boolean
  isMobileOpen: boolean
  onToggleCollapse: () => void
  onCloseMobile: () => void
}

interface SidebarNavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badgeKey?: 'pendingBookings' | 'openTickets'
}

interface SidebarNavGroup {
  title: string
  items: SidebarNavItem[]
}

const NAV_GROUPS: SidebarNavGroup[] = [
  {
    title: 'Utama',
    items: [
      { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
      { to: '/admin/analytics', label: 'Analitik & Prediksi', icon: TrendingUp },
    ],
  },
  {
    title: 'Operasional',
    items: [
      {
        to: '/admin/bookings',
        label: 'Manajemen Booking',
        icon: CalendarCheck2,
        badgeKey: 'pendingBookings',
      },
      {
        to: '/admin/tickets',
        label: 'Tiket Keluhan',
        icon: MessageSquareWarning,
        badgeKey: 'openTickets',
      },
      {
        to: '/admin/reviews',
        label: 'Ulasan & Sentimen',
        icon: Star,
      },
      {
        to: '/admin/whatsapp',
        label: 'Bot WhatsApp Admin',
        icon: QrCode,
      },
    ],
  },
  {
    title: 'Master Data',
    items: [
      { to: '/admin/rooms', label: 'Tipe Kamar', icon: BedDouble },
      { to: '/admin/addons', label: 'Add-ons', icon: PackagePlus },
    ],
  },
]

function SidebarNavContent({
  isCollapsed,
  onNavigate,
}: {
  isCollapsed: boolean
  onNavigate?: () => void
}) {
  const kpi = useAdminOperationsStore((state) => state.kpi)

  const getBadgeCount = (key?: 'pendingBookings' | 'openTickets'): number => {
    if (!kpi || !key) return 0
    if (key === 'pendingBookings') return kpi.pending_bookings_count
    return kpi.open_tickets_count
  }

  return (
    <nav
      className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-6"
      aria-label="Menu Admin"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="space-y-1.5">
          {!isCollapsed && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-coklat-emas/75">
              {group.title}
            </p>
          )}

          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon
              const badgeCount = getBadgeCount(item.badgeKey)

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  title={isCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      isCollapsed ? 'justify-center' : 'justify-between'
                    } ${
                      isActive
                        ? 'bg-rindang-800 text-coklat-emas shadow-sm border border-coklat-emas/25'
                        : 'text-gray-300 hover:bg-white/[0.07] hover:text-white border border-transparent'
                    }`
                  }
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>

                  {badgeCount > 0 && !isCollapsed && (
                    <span className="px-2 py-0.5 rounded-full bg-coklat-muda text-white text-[10px] font-bold shrink-0">
                      {badgeCount}
                    </span>
                  )}

                  {badgeCount > 0 && isCollapsed && (
                    <span className="w-2 h-2 rounded-full bg-coklat-muda absolute top-2 right-2" />
                  )}
                </NavLink>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}

export function AdminSidebar({
  isCollapsed,
  isMobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: AdminSidebarProps) {
  return (
    <>
      <aside
        className={`hidden lg:flex flex-col shrink-0 overflow-x-hidden sticky top-16 h-[calc(100vh-4rem)] bg-rindang-950 text-white border-r border-white/10 transition-[width] duration-200 ${
          isCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <SidebarNavContent isCollapsed={isCollapsed} />

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap overflow-hidden text-gray-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer ${
              isCollapsed ? 'justify-center' : ''
            }`}
            aria-label={isCollapsed ? 'Perluas Menu' : 'Kecilkan Menu'}
            title={isCollapsed ? 'Perluas Menu' : 'Kecilkan Menu'}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 shrink-0" />
                <span>Kecilkan Menu</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Admin Mobile"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-rindang-950/70 backdrop-blur-xs"
          />

          <aside className="relative z-10 w-72 max-w-[85vw] h-full overflow-x-hidden bg-rindang-950 text-white flex flex-col shadow-2xl border-r border-white/10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/logo-icon-transparent-gold.png"
                  alt="Logo Kos Rindang"
                  className="h-8 w-auto object-contain"
                />
                <span className="font-display text-lg font-extrabold text-white">
                  Menu Admin
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Tutup Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <SidebarNavContent
              isCollapsed={false}
              onNavigate={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  )
}
