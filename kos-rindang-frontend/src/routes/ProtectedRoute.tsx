import { Loader2 } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/useAuthStore.ts'
import type { UserRole } from '../types/auth.ts'
import { useRouteSeo } from '../utils/useRouteSeo.ts'

interface ProtectedRouteProps {
  children: ReactNode
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  useRouteSeo()
  const location = useLocation()
  const {
    user,
    isAuthenticated,
    isCheckingSession,
    hasCheckedSession,
    checkSession,
  } = useAuthStore()

  useEffect(() => {
    if (!hasCheckedSession) {
      void checkSession()
    }
  }, [hasCheckedSession, checkSession])

  if (!hasCheckedSession || isCheckingSession) {
    return (
      <div className="min-h-screen bg-rindang-50 flex flex-col items-center justify-center gap-3 text-rindang-900">
        <Loader2 className="w-7 h-7 animate-spin text-coklat-tua" />
        <p className="text-xs font-semibold text-ink-muted">
          Memeriksa sesi akun...
        </p>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
