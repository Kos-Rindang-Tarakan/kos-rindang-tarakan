import { useEffect } from 'react'
import { WhatsappPairingPanel } from '../../components/admin/WhatsappPairingPanel.tsx'
import { IS_MOCK_MODE } from '../../config/siteConfig.ts'
import { useAdminWhatsappStore } from '../../stores/admin/useAdminWhatsappStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'

const QR_POLL_INTERVAL_MS = 15_000

export function AdminWhatsappPage() {
  const {
    session,
    qrData,
    isLoadingSession,
    isPreparingSession,
    isLoadingQr,
    errorMessage,
    fetchSession,
    prepareSession,
    fetchQr,
    simulateMockStatus,
  } = useAdminWhatsappStore()
  const showToast = useToastStore((state) => state.showToast)

  const currentStatus = qrData?.status ?? session?.status

  useEffect(() => {
    let active = true
    void (async () => {
      const loaded = await fetchSession()
      if (!active || !loaded) return
      if (loaded.status === 'SCAN_QR_CODE' || loaded.status === 'STARTING') {
        await fetchQr({ silent: true })
      }
    })()

    return () => {
      active = false
    }
  }, [fetchSession, fetchQr])

  useEffect(() => {
    if (
      (currentStatus !== 'SCAN_QR_CODE' && currentStatus !== 'STARTING') ||
      errorMessage
    ) {
      return
    }

    const timer = window.setInterval(() => {
      void fetchQr({ silent: true })
    }, QR_POLL_INTERVAL_MS)

    return () => {
      window.clearInterval(timer)
    }
  }, [currentStatus, errorMessage, fetchQr])

  const handlePrepareAndShowQr = async () => {
    const ensured = await prepareSession()
    if (!ensured) return

    if (ensured.status === 'WORKING') {
      showToast('WhatsApp Admin sudah aktif dan terhubung.')
      return
    }

    const qr = await fetchQr()
    if (qr?.status === 'WORKING') {
      showToast('WhatsApp Admin berhasil terhubung.')
    } else if (qr) {
      showToast('Kode QR siap. Silakan pindai melalui WhatsApp di ponsel Admin.', 'info')
    }
  }

  const handleRefreshAll = async () => {
    const loaded = await fetchSession()
    if (!loaded) return
    if (loaded.status === 'SCAN_QR_CODE' || loaded.status === 'STARTING') {
      await fetchQr()
    }
  }

  return (
    <WhatsappPairingPanel
      session={session}
      qrData={qrData}
      isLoadingSession={isLoadingSession}
      isPreparingSession={isPreparingSession}
      isLoadingQr={isLoadingQr}
      errorMessage={errorMessage}
      isMockMode={IS_MOCK_MODE}
      onRefreshAll={() => void handleRefreshAll()}
      onPrepareAndShowQr={() => void handlePrepareAndShowQr()}
      onRefreshQr={() => void fetchQr()}
      onSimulateMockStatus={(status) => void simulateMockStatus(status)}
    />
  )
}
