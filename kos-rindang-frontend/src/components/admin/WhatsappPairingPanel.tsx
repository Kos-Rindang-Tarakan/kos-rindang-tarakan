import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Link2,
  Loader2,
  Play,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from 'lucide-react'
import { AdminPageHeader } from './AdminPageHeader.tsx'
import type {
  WhatsAppQrData,
  WhatsAppSessionData,
  WhatsAppSessionStatus,
} from '../../types/admin.ts'
import { getWhatsappStatusMeta } from '../../utils/whatsappStatus.ts'

export interface WhatsappPairingPanelProps {
  session: WhatsAppSessionData | null
  qrData: WhatsAppQrData | null
  isLoadingSession: boolean
  isPreparingSession: boolean
  isLoadingQr: boolean
  errorMessage: string | null
  isMockMode?: boolean
  onRefreshAll: () => void
  onPrepareAndShowQr: () => void
  onRefreshQr: () => void
  onSimulateMockStatus?: (status: WhatsAppSessionStatus) => void
}

export function WhatsappPairingPanel({
  session,
  qrData,
  isLoadingSession,
  isPreparingSession,
  isLoadingQr,
  errorMessage,
  isMockMode = false,
  onRefreshAll,
  onPrepareAndShowQr,
  onRefreshQr,
  onSimulateMockStatus,
}: WhatsappPairingPanelProps) {
  const currentStatus = qrData?.status ?? session?.status
  const statusMeta = getWhatsappStatusMeta(currentStatus)
  const isBusy = isLoadingSession || isPreparingSession || isLoadingQr
  const shouldShowQrPanel =
    currentStatus === 'SCAN_QR_CODE' || currentStatus === 'STARTING'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="BOT WHATSAPP ADMIN"
        title="Pairing & Status WhatsApp Admin"
        description="Hubungkan nomor WhatsApp Admin agar pengelola dapat mengecek kamar kosong, data pemesanan, dan laporan kos langsung lewat chat WhatsApp."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={onRefreshAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rindang-900/15 bg-white text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingSession ? 'animate-spin' : ''}`}
              />
              <span>Muat Ulang Status</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={onPrepareAndShowQr}
              className="btn-shiny-brown inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow cursor-pointer disabled:opacity-50"
            >
              {isPreparingSession ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>
                {isPreparingSession
                  ? 'Menyiapkan Koneksi...'
                  : 'Siapkan Koneksi & QR'}
              </span>
            </button>
          </div>
        }
      />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 font-medium">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{errorMessage}</p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onRefreshAll}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100/70 transition-colors cursor-pointer shrink-0 w-fit disabled:opacity-50"
          >
            Coba Lagi
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
                STATUS KONEKSI
              </p>
              <h2 className="font-display text-xl font-extrabold text-rindang-900 mt-0.5">
                Bot WhatsApp Kos Rindang
              </h2>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold shrink-0 ${statusMeta.badgeClass}`}
            >
              {statusMeta.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : statusMeta.tone === 'danger' ? (
                <WifiOff className="w-4 h-4 shrink-0" />
              ) : (
                <Smartphone className="w-4 h-4 shrink-0" />
              )}
              <span>{statusMeta.label}</span>
            </span>
          </div>

          {isLoadingSession && !session ? (
            <div className="py-8 flex items-center gap-2 text-xs font-semibold text-ink-muted">
              <Loader2 className="w-4 h-4 animate-spin text-coklat-tua" />
              <span>Memeriksa status koneksi WhatsApp...</span>
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              {statusMeta.description}
            </p>
          )}

          <div className="rounded-2xl bg-rindang-50 border border-rindang-900/10 p-4 space-y-2.5 text-xs text-rindang-900">
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck className="w-4 h-4 text-coklat-tua shrink-0" />
              <span>Panduan Singkat</span>
            </div>
            <ul className="space-y-1.5 text-ink-muted list-disc pl-5 leading-relaxed">
              <li>
                Bot hanya membalas pesan dari nomor WhatsApp Admin yang sudah
                terdaftar di sistem.
              </li>
              <li>
                Admin dapat langsung menanyakan ketersediaan kamar, pemesanan
                menunggu konfirmasi, keluhan penghuni, serta ringkasan ulasan.
              </li>
              <li>
                Kode QR diperbarui otomatis secara berkala selama proses
                penautan agar tetap aman saat dipindai.
              </li>
            </ul>
          </div>

          {isMockMode && onSimulateMockStatus && (
            <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink-muted">
                Simulasi Mode Mock:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSimulateMockStatus('SCAN_QR_CODE')}
                  className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  Simulasi Scan QR
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateMockStatus('WORKING')}
                  className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  Simulasi Terhubung
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-gray-100">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
                TAUTKAN PERANGKAT
              </p>
              <h2 className="font-display text-xl font-extrabold text-rindang-900 mt-0.5">
                Kode QR WhatsApp
              </h2>
            </div>

            {shouldShowQrPanel && (
              <button
                type="button"
                disabled={isLoadingQr}
                onClick={onRefreshQr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rindang-900/15 text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoadingQr ? 'animate-spin' : ''}`}
                />
                <span>Perbarui QR</span>
              </button>
            )}
          </div>

          {currentStatus === 'WORKING' ? (
            <div className="py-10 px-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-2.5">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
              <h3 className="font-display text-lg font-bold text-rindang-900">
                Perangkat WhatsApp Sudah Tertaut
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
                WhatsApp Admin sudah aktif dan siap digunakan. Anda tidak perlu
                memindai kode QR lagi.
              </p>
            </div>
          ) : shouldShowQrPanel ? (
            <div className="flex flex-col items-center text-center space-y-4 py-2">
              {isLoadingQr && !qrData?.qr ? (
                <div className="w-56 h-56 rounded-2xl bg-rindang-50 border border-rindang-900/10 flex flex-col items-center justify-center gap-2 text-xs text-ink-muted">
                  <Loader2 className="w-6 h-6 animate-spin text-coklat-tua" />
                  <span>Memuat kode QR terbaru...</span>
                </div>
              ) : qrData?.qr ? (
                <div className="p-4 rounded-3xl bg-white border-2 border-rindang-900/15 shadow-sm">
                  <img
                    src={qrData.qr}
                    alt="Kode QR Pairing WhatsApp Admin Kos Rindang"
                    className="w-52 h-52 object-contain"
                  />
                </div>
              ) : (
                <div className="w-56 h-56 rounded-2xl bg-rindang-50 border border-rindang-900/10 flex flex-col items-center justify-center gap-2 p-4 text-xs text-ink-muted">
                  <QrCode className="w-8 h-8 text-coklat-tua" />
                  <span>
                    Kode QR belum tampil. Tekan &ldquo;Perbarui QR&rdquo; untuk
                    memuat ulang kode QR.
                  </span>
                </div>
              )}

              <div className="w-full max-w-md rounded-2xl bg-rindang-50/70 border border-rindang-900/10 p-3.5 text-xs text-ink-muted space-y-2">
                <p className="font-bold text-rindang-900">
                  Cara Menautkan di Ponsel Admin
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 leading-relaxed">
                  <span className="inline-flex items-center gap-1 font-semibold text-rindang-900">
                    <Smartphone className="w-3.5 h-3.5 text-coklat-tua shrink-0" />
                    <span>Buka WhatsApp</span>
                  </span>
                  <ChevronRight
                    className="w-3.5 h-3.5 text-coklat-tua shrink-0"
                    aria-hidden="true"
                  />
                  <span className="inline-flex items-center gap-1 font-semibold text-rindang-900">
                    <Link2 className="w-3.5 h-3.5 text-coklat-tua shrink-0" />
                    <span>Perangkat Tertaut</span>
                  </span>
                  <ChevronRight
                    className="w-3.5 h-3.5 text-coklat-tua shrink-0"
                    aria-hidden="true"
                  />
                  <span className="inline-flex items-center gap-1 font-semibold text-rindang-900">
                    <QrCode className="w-3.5 h-3.5 text-coklat-tua shrink-0" />
                    <span>Tautkan Perangkat</span>
                  </span>
                </div>
                <p className="text-[11px]">
                  Setelah terbuka, arahkan kamera ponsel ke kode QR di atas.
                </p>
              </div>
            </div>
          ) : (
            <div className="py-10 px-4 rounded-2xl bg-rindang-50 border border-rindang-900/10 text-center space-y-3">
              <QrCode className="w-9 h-9 text-coklat-tua mx-auto" />
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-rindang-900">
                  Koneksi Belum Siap Dipindai
                </h3>
                <p className="text-xs text-ink-muted max-w-sm mx-auto leading-relaxed">
                  Tekan tombol <strong>Siapkan Koneksi &amp; QR</strong> di
                  kanan atas untuk memulai koneksi dan menampilkan kode QR
                  penautan.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
