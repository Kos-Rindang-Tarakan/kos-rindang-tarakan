import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ShinyButton } from '../components/ui/ShinyButton.tsx'
import { Toast } from '../components/ui/Toast.tsx'
import { IS_MOCK_MODE, SITE_CONFIG } from '../config/siteConfig.ts'
import { useAuthStore } from '../stores/useAuthStore.ts'
import { useToastStore } from '../stores/useToastStore.ts'
import type { UserRole } from '../types/auth.ts'
import { useRouteSeo } from '../utils/useRouteSeo.ts'

function resolvePostLoginPath(role: UserRole, fromPath?: string): string {
  if (role === 'ADMIN') {
    return fromPath && fromPath !== '/login' ? fromPath : '/admin'
  }
  return '/'
}

export function LoginPage() {
  useRouteSeo()
  const navigate = useNavigate()
  const location = useLocation()
  const showToast = useToastStore((state) => state.showToast)
  const {
    user,
    isAuthenticated,
    hasCheckedSession,
    isSubmitting,
    errorMessage,
    checkSession,
    submitLogin,
    clearError,
  } = useAuthStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (!hasCheckedSession) {
      void checkSession()
    }
  }, [hasCheckedSession, checkSession])

  useEffect(() => {
    if (isAuthenticated && user) {
      const fromPath = (location.state as { from?: string } | null)?.from
      navigate(resolvePostLoginPath(user.role, fromPath), { replace: true })
    }
  }, [isAuthenticated, user, location.state, navigate])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return

    try {
      const loggedInUser = await submitLogin({ email, password })
      showToast(`Selamat datang, ${loggedInUser.name}!`)
    } catch {
      return
    }
  }

  const handleFillDemo = () => {
    clearError()
    setEmail('admin@kosrindang.id')
    setPassword('PasswordKuat123!')
  }

  return (
    <div className="min-h-screen bg-rindang-50 grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 relative bg-rindang-900 text-white p-12 flex-col justify-between overflow-hidden">
        <img
          src="/images/area-parkir-dan-gedung-tiga-lantai.jpg"
          alt="Area parkir dan gedung Kos Rindang Tarakan"
          className="absolute inset-0 w-full h-full object-cover opacity-20 select-none pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-rindang-950/85 via-rindang-900/80 to-rindang-950/95"
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <img
              src="/images/logo-icon-transparent-gold.png"
              alt={`Logo ${SITE_CONFIG.fullBrandName}`}
              className="h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">
              {SITE_CONFIG.brandName}
            </span>
          </Link>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-coklat-emas">
            {SITE_CONFIG.tagline.toUpperCase()}
          </p>
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            Portal Akun Kos Rindang Tarakan
          </h1>
          <p className="text-sm text-emerald-50/80 leading-relaxed">
            Masuk menggunakan akun terdaftar untuk mengakses layanan pengelolaan
            properti, status pemesanan, dan operasional hunian Kos Rindang.
          </p>
        </div>

        <div className="relative z-10 text-xs text-gray-400">
          &copy; 2026 {SITE_CONFIG.fullBrandName} · {SITE_CONFIG.city}
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-center items-center px-4 sm:px-8 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rindang-900 hover:text-coklat-tua transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </Link>
            <img
              src="/images/logo-transparent-green.png"
              alt={`Logo ${SITE_CONFIG.fullBrandName}`}
              className="h-9 w-auto object-contain lg:hidden"
            />
          </div>

          <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card p-7 sm:p-8 space-y-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
                MASUK AKUN
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-rindang-900 mt-1">
                Selamat Datang Kembali
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-1.5">
                Masukkan email dan password Anda untuk melanjutkan.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="loginEmail"
                  className="block text-xs font-semibold text-gray-700 mb-1.5"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="loginEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => {
                      if (errorMessage) clearError()
                      setEmail(event.target.value)
                    }}
                    placeholder="nama@kosrindang.id"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 focus:bg-white focus:border-coklat-muda outline-none text-sm text-rindang-900 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="loginPassword"
                  className="block text-xs font-semibold text-gray-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="loginPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => {
                      if (errorMessage) clearError()
                      setPassword(event.target.value)
                    }}
                    placeholder="Masukkan password Anda"
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 focus:bg-white focus:border-coklat-muda outline-none text-sm text-rindang-900 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-rindang-900 transition-colors cursor-pointer"
                    aria-label={
                      showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <ShinyButton
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <span>Masuk</span>
                )}
              </ShinyButton>
            </form>

            {IS_MOCK_MODE && (
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3 text-xs">
                <div className="text-ink-muted">
                  <p className="font-semibold text-rindang-900">Mode Mock Aktif</p>
                  <p className="text-[11px]">
                    Akun uji: <span className="font-mono">admin@kosrindang.id</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="px-3 py-1.5 rounded-lg bg-coklat-soft text-coklat-tua font-bold hover:bg-coklat-muda hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  Isi Akun Uji
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Toast />
    </div>
  )
}
