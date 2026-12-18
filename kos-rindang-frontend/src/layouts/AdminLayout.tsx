import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { setAdminUnauthorizedHandler } from '../api/axiosClient.ts'
import { AdminSidebar } from '../components/admin/AdminSidebar.tsx'
import { AdminTopbar } from '../components/admin/AdminTopbar.tsx'
import { ScrollToTop } from '../components/layout/ScrollToTop.tsx'
import { Toast } from '../components/ui/Toast.tsx'
import { useAdminOperationsStore } from '../stores/admin/useAdminOperationsStore.ts'
import { useAuthStore } from '../stores/useAuthStore.ts'
import { useToastStore } from '../stores/useToastStore.ts'
import { useRouteSeo } from '../utils/useRouteSeo.ts'

export function AdminLayout() {
  useRouteSeo()
  const navigate = useNavigate()
  const fetchKpi = useAdminOperationsStore((state) => state.fetchKpi)
  const showToast = useToastStore((state) => state.showToast)

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  useEffect(() => {
    void fetchKpi()
  }, [fetchKpi])

  useEffect(() => {
    setAdminUnauthorizedHandler(() => {
      if (!useAuthStore.getState().isAuthenticated) return

      useAuthStore.setState({
        user: null,
        session: null,
        isAuthenticated: false,
        hasCheckedSession: true,
      })
      showToast('Sesi admin telah berakhir. Silakan masuk kembali.', 'error')
      navigate('/login', { replace: true })
    })

    return () => setAdminUnauthorizedHandler(null)
  }, [navigate, showToast])

  return (
    <div className="min-h-screen flex flex-col bg-rindang-50 text-ink">
      <ScrollToTop />
      <AdminTopbar
        onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
      />

      <div className="flex flex-1 min-h-0">
        <AdminSidebar
          isCollapsed={isSidebarCollapsed}
          isMobileOpen={isMobileSidebarOpen}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      <Toast />
    </div>
  )
}
