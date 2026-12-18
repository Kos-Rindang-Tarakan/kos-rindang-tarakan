import {
  CheckCircle2,
  Copy,
  DoorOpen,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { SITE_CONFIG } from '../../config/siteConfig.ts'
import {
  useBookingStore,
  type BookingModalDefaults,
} from '../../stores/useBookingStore.ts'
import { useRoomStore } from '../../stores/useRoomStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'
import type { DailyAddonSelection } from '../../types/room.ts'
import { BOOKING_STATUS_META } from '../../utils/bookingStatus.ts'
import { UNIT_AVAILABILITY_META } from '../../utils/roomUnitStatus.ts'
import {
  copyToClipboard,
  formatAddonPriceSuffix,
  formatDateTimeId,
  formatRupiah,
  getDefaultCheckInDate,
  getMakassarDateString,
  normalizePhoneNumber,
} from '../../utils/formatters.ts'
import { Modal } from '../ui/Modal.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface BookingModalContentProps {
  defaults: BookingModalDefaults
  onClose: () => void
}

function BookingModalContent({ defaults, onClose }: BookingModalContentProps) {
  const navigate = useNavigate()
  const { rooms, addons, fetchRooms, fetchAddons } = useRoomStore()
  const {
    roomUnitsByRoomId,
    loadingUnitsRoomId,
    unitsError,
    isSubmitting,
    submitError,
    createdBooking,
    fetchBookingRoomUnits,
    clearSubmitError,
    submitBooking,
  } = useBookingStore()
  const showToast = useToastStore((state) => state.showToast)

  const initialRoomId =
    defaults.roomId ||
    rooms.find((r) => r.available_stock > 0)?.id ||
    rooms[0]?.id ||
    ''

  const [selectedRoomId, setSelectedRoomId] = useState(initialRoomId)
  const [selectedUnitId, setSelectedUnitId] = useState(defaults.unitId ?? '')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [occupation, setOccupation] = useState('')
  const [checkInDate, setCheckInDate] = useState(() => getDefaultCheckInDate(3))
  const [durationMonths, setDurationMonths] = useState(
    Math.max(1, defaults.durationMonths || 1),
  )
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>(
    defaults.addonIds || [],
  )
  const [selectedDailyAddons, setSelectedDailyAddons] = useState<
    DailyAddonSelection[]
  >(defaults.dailyAddons || [])
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    void fetchRooms()
    void fetchAddons()
  }, [fetchRooms, fetchAddons])

  const activeRoomId =
    selectedRoomId ||
    rooms.find((r) => r.available_stock > 0)?.id ||
    rooms[0]?.id ||
    ''

  useEffect(() => {
    if (!activeRoomId) return
    void fetchBookingRoomUnits(activeRoomId)
  }, [activeRoomId, fetchBookingRoomUnits])

  const selectedRoom = rooms.find((room) => room.id === activeRoomId)
  const isLoadingUnits = Boolean(activeRoomId) && loadingUnitsRoomId === activeRoomId
  const roomUnits = activeRoomId ? (roomUnitsByRoomId[activeRoomId] ?? []) : []
  const errorMessage = validationError || submitError

  const availableUnits = roomUnits.filter(
    (unit) => unit.availability === 'available',
  )
  const activeUnitId = roomUnits.some(
    (unit) => unit.id === selectedUnitId && unit.availability === 'available',
  )
    ? selectedUnitId
    : defaults.unitId &&
        roomUnits.some(
          (unit) =>
            unit.id === defaults.unitId && unit.availability === 'available',
        )
      ? defaults.unitId
      : (availableUnits[0]?.id ?? '')

  const hasStock =
    (selectedRoom?.available_stock ?? 0) > 0 &&
    (roomUnits.length === 0 || availableUnits.length > 0)

  const monthlyAddons = addons.filter((addon) => addon.pricing_unit === 'MONTH')
  const dailyAddons = addons.filter((addon) => addon.pricing_unit === 'DAY')

  const addonsMonthly = monthlyAddons
    .filter((addon) => selectedAddonIds.includes(addon.id))
    .reduce((sum, addon) => sum + addon.price, 0)

  const dailyAddonsTotal = selectedDailyAddons.reduce((sum, selection) => {
    const matched = dailyAddons.find((addon) => addon.id === selection.addon_id)
    if (!matched) return sum
    return sum + matched.price * selection.estimated_days * selection.quantity
  }, 0)

  const estimatedTotal =
    ((selectedRoom?.monthly_price ?? 0) + addonsMonthly) *
      Math.max(1, durationMonths || 1) +
    dailyAddonsTotal

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId],
    )
  }

  const toggleDailyAddon = (addonId: string) => {
    setSelectedDailyAddons((prev) =>
      prev.some((item) => item.addon_id === addonId)
        ? prev.filter((item) => item.addon_id !== addonId)
        : [...prev, { addon_id: addonId, estimated_days: 2, quantity: 1 }],
    )
  }

  const updateDailyAddon = (
    addonId: string,
    field: 'estimated_days' | 'quantity',
    value: number,
  ) => {
    const safeValue = Math.max(
      1,
      Math.min(field === 'estimated_days' ? 365 : 10, Math.floor(value) || 1),
    )
    setSelectedDailyAddons((prev) =>
      prev.map((item) =>
        item.addon_id === addonId ? { ...item, [field]: safeValue } : item,
      ),
    )
  }

  const minCheckInDate = getMakassarDateString(0)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeRoomId || !hasStock || isSubmitting) return

    const cleanName = customerName.trim()
    const normalizedPhone = normalizePhoneNumber(customerPhone)
    const cleanOccupation = occupation.trim()
    const parsedDuration = Number(durationMonths)

    let nextValidationError: string | null = null
    if (!cleanName) {
      nextValidationError = 'Nama lengkap wajib diisi.'
    } else if (normalizedPhone.length < 8 || normalizedPhone.length > 20) {
      nextValidationError =
        'Nomor WhatsApp harus terdiri dari 8–20 digit angka yang valid.'
    } else if (!cleanOccupation) {
      nextValidationError = 'Pekerjaan wajib diisi.'
    } else if (!checkInDate || checkInDate < minCheckInDate) {
      nextValidationError = 'Tanggal masuk tidak boleh kurang dari hari ini (WITA).'
    } else if (
      !Number.isInteger(parsedDuration) ||
      parsedDuration < 1 ||
      parsedDuration > 24
    ) {
      nextValidationError =
        'Durasi sewa harus bilangan bulat antara 1 hingga 24 bulan.'
    }

    if (nextValidationError) {
      setValidationError(nextValidationError)
      showToast(nextValidationError, 'error')
      return
    }

    if (isLoadingUnits) {
      const waitMsg = 'Mohon tunggu, daftar nomor unit sedang dimuat.'
      setValidationError(waitMsg)
      showToast(waitMsg, 'error')
      return
    }
    if (unitsError) {
      setValidationError('Daftar nomor unit gagal dimuat. Silakan muat ulang.')
      showToast('Daftar nomor unit gagal dimuat.', 'error')
      return
    }
    if (!activeUnitId) {
      const noUnitMsg =
        'Belum ada nomor unit yang tersedia pada tipe kamar ini.'
      setValidationError(noUnitMsg)
      showToast(noUnitMsg, 'error')
      return
    }

    setValidationError(null)
    clearSubmitError()

    try {
      const result = await submitBooking({
        room_id: activeRoomId,
        unit_id: activeUnitId,
        customer_name: cleanName,
        customer_phone: customerPhone,
        occupation: cleanOccupation,
        check_in_date: checkInDate,
        duration_months: parsedDuration,
        addon_ids: selectedAddonIds,
        daily_addons: selectedDailyAddons,
      })

      showToast(
        `Booking ${result.booking_code} berhasil dibuat. Unit ditahan sementara untuk Anda.`,
      )
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal mengajukan pemesanan. Silakan coba lagi.'
      showToast(message, 'error')
    }
  }

  const handleCopyCode = async () => {
    if (!createdBooking) return
    await copyToClipboard(createdBooking.booking_code)
    showToast(`Kode booking ${createdBooking.booking_code} disalin!`)
  }

  const handleTrackNow = () => {
    if (!createdBooking) return
    const code = createdBooking.booking_code
    onClose()
    navigate(`/lacak-booking?code=${encodeURIComponent(code)}`)
  }

  const successStatusLabel = createdBooking
    ? createdBooking.status === 'PENDING_SOFT_HOLD'
      ? 'Menunggu Konfirmasi Admin'
      : BOOKING_STATUS_META[createdBooking.status]?.label || createdBooking.status
    : ''

  return (
    <div className="p-6 sm:p-7 overflow-y-auto">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
            PEMESANAN MANDIRI · RESERVASI KAMAR
          </p>
          <h3
            id="booking-modal-title"
            className="font-display text-2xl font-extrabold text-rindang-900 mt-1"
          >
            Booking Mandiri
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-rindang-900 hover:bg-gray-100 transition-colors cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {createdBooking ? (
        <div className="space-y-4 text-center py-2">
          <img
            src="/images/logo-transparent-green.png"
            alt={`Logo ${SITE_CONFIG.fullBrandName}`}
            className="h-12 w-auto mx-auto object-contain"
          />
          <div className="w-14 h-14 mx-auto rounded-full bg-rindang-100 text-rindang-900 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Status: {successStatusLabel}
            </p>
            <h4 className="font-display text-xl font-bold text-rindang-900 mt-2">
              Kamar Berhasil Ditahan Sementara!
            </h4>
            <div className="mt-3 p-3.5 rounded-2xl bg-rindang-50 border border-rindang-900/10 text-left space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Kode Booking</span>
                <span className="font-display font-extrabold text-rindang-900">
                  {createdBooking.booking_code}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Tipe Kamar</span>
                <span className="font-semibold text-rindang-900">
                  {createdBooking.room_name} ({createdBooking.duration_months} bln)
                </span>
              </div>
              {createdBooking.unit_code && (
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Nomor Unit</span>
                  <span className="font-mono font-bold text-rindang-900">
                    {createdBooking.unit_code}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Estimasi Total</span>
                <span className="font-bold text-coklat-tua">
                  {formatRupiah(createdBooking.total_estimated_cost)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Batas Konfirmasi</span>
                <span className="font-medium text-rindang-900">
                  {formatDateTimeId(createdBooking.soft_hold_expires_at)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <a
              href={createdBooking.whatsapp_confirm_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-shiny-brown inline-flex items-center justify-center gap-2 w-full rounded-lg px-5 py-2.5 text-xs sm:text-sm font-semibold shadow"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Kirim Konfirmasi via WhatsApp</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-rindang-900/20 text-xs font-semibold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Kode</span>
              </button>
              <button
                type="button"
                onClick={handleTrackNow}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-rindang-900/20 text-xs font-semibold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Lacak Status</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="bookingRoomSelect"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              Tipe Kamar
            </label>
            <select
              id="bookingRoomSelect"
              value={activeRoomId}
              onChange={(event) => {
                setSelectedRoomId(event.target.value)
                setSelectedUnitId('')
              }}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium focus:outline-none focus:border-coklat-muda bg-white"
            >
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} — {formatRupiah(room.monthly_price)}/bln (
                  {room.available_stock > 0
                    ? `${room.available_stock} tersedia`
                    : 'Sedang Penuh / Dipesan'}
                  )
                </option>
              ))}
            </select>
            {selectedRoom && !hasStock && (
              <p className="text-xs text-rose-600 font-medium mt-1">
                Semua unit pada tipe ini sedang terisi atau sedang dipesan.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                <DoorOpen className="w-3.5 h-3.5 text-coklat-tua" />
                <span>Pilih Nomor Unit</span>
              </span>
              {activeRoomId && (
                <button
                  type="button"
                  disabled={isLoadingUnits}
                  onClick={() => void fetchBookingRoomUnits(activeRoomId)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-coklat-tua hover:underline cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isLoadingUnits ? 'animate-spin' : ''}`}
                  />
                  <span>Segarkan</span>
                </button>
              )}
            </div>

            {isLoadingUnits ? (
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rindang-50 border border-rindang-900/10 text-xs text-ink-muted">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-coklat-tua" />
                <span>Memuat daftar nomor unit tersedia...</span>
              </div>
            ) : unitsError ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-700">
                <span>{unitsError}</span>
                <button
                  type="button"
                  onClick={() => void fetchBookingRoomUnits(activeRoomId)}
                  className="font-bold underline shrink-0 cursor-pointer"
                >
                  Coba lagi
                </button>
              </div>
            ) : roomUnits.length === 0 ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-ink-muted">
                Belum ada unit aktif yang terdaftar pada tipe kamar ini.
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto pr-1 grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                {roomUnits.map((unit) => {
                  const isAvailable = unit.availability === 'available'
                  const isSelected = activeUnitId === unit.id
                  const meta = UNIT_AVAILABILITY_META[unit.availability]

                  return (
                    <button
                      key={unit.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedUnitId(unit.id)}
                      title={`${unit.code} · ${meta.label}`}
                      className={`px-2.5 py-2 rounded-xl border text-left transition-colors ${
                        !isAvailable
                          ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-70'
                          : isSelected
                            ? 'bg-rindang-900 border-rindang-900 text-coklat-emas shadow-xs cursor-pointer'
                            : 'bg-white border-gray-200 text-rindang-900 hover:border-coklat-muda hover:bg-rindang-50 cursor-pointer'
                      }`}
                    >
                      <span className="block font-mono text-xs font-bold leading-tight">
                        {unit.code}
                      </span>
                      <span
                        className={`block text-[10px] font-semibold mt-0.5 ${
                          isSelected
                            ? 'text-coklat-emas/90'
                            : isAvailable
                              ? 'text-emerald-700'
                              : 'text-gray-400'
                        }`}
                      >
                        {isSelected ? 'Dipilih' : meta.shortLabel}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="bookingCustomerName"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Nama Lengkap
              </label>
              <input
                id="bookingCustomerName"
                type="text"
                required
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Budi Santoso"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
              />
            </div>
            <div>
              <label
                htmlFor="bookingCustomerPhone"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Nomor WhatsApp
              </label>
              <input
                id="bookingCustomerPhone"
                type="tel"
                required
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="bookingOccupation"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              Pekerjaan
            </label>
            <input
              id="bookingOccupation"
              type="text"
              required
              value={occupation}
              onChange={(event) => setOccupation(event.target.value)}
              placeholder="Karyawan Swasta / BUMN / Tenaga Kesehatan"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="bookingCheckIn"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Tanggal Masuk
              </label>
              <input
                id="bookingCheckIn"
                type="date"
                min={minCheckInDate}
                required
                value={checkInDate}
                onChange={(event) => setCheckInDate(event.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
              />
            </div>
            <div>
              <label
                htmlFor="bookingDuration"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Durasi (Bulan)
              </label>
              <input
                id="bookingDuration"
                type="number"
                min={1}
                max={24}
                required
                value={durationMonths}
                onChange={(event) =>
                  setDurationMonths(Math.max(1, Number(event.target.value) || 1))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
              />
            </div>
          </div>

          {addons.length > 0 && (
            <div>
              <span className="block text-xs font-semibold text-gray-700 mb-1.5">
                Fasilitas Tambahan (Opsional)
              </span>
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {monthlyAddons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id)
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-coklat-soft border-coklat-muda text-rindang-900'
                          : 'bg-rindang-50 border-gray-200 text-ink-muted hover:border-coklat-muda/50'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="accent-coklat-muda w-3.5 h-3.5"
                        />
                        <span className="truncate font-medium text-rindang-900">
                          {addon.name}
                        </span>
                      </span>
                      <span className="font-semibold text-coklat-tua shrink-0">
                        +{formatRupiah(addon.price)}
                        {formatAddonPriceSuffix(addon.pricing_unit)}
                      </span>
                    </label>
                  )
                })}

                {dailyAddons.map((addon) => {
                  const selection = selectedDailyAddons.find(
                    (item) => item.addon_id === addon.id,
                  )
                  const checked = Boolean(selection)

                  return (
                    <div
                      key={addon.id}
                      className={`rounded-xl border text-xs transition-colors ${
                        checked
                          ? 'bg-coklat-soft border-coklat-muda text-rindang-900'
                          : 'bg-rindang-50 border-gray-200 text-ink-muted hover:border-coklat-muda/50'
                      }`}
                    >
                      <label className="flex items-center justify-between gap-2 px-3 py-2 cursor-pointer">
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDailyAddon(addon.id)}
                            className="accent-coklat-muda w-3.5 h-3.5"
                          />
                          <span className="truncate font-medium text-rindang-900">
                            {addon.name}
                          </span>
                        </span>
                        <span className="font-semibold text-coklat-tua shrink-0">
                          +{formatRupiah(addon.price)}
                          {formatAddonPriceSuffix(addon.pricing_unit)}
                        </span>
                      </label>

                      {selection && (
                        <div className="px-3 pb-2.5 pt-1 border-t border-coklat-muda/25 grid grid-cols-2 gap-2">
                          <label className="block">
                            <span className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                              Hari
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={365}
                              value={selection.estimated_days}
                              onChange={(event) =>
                                updateDailyAddon(
                                  addon.id,
                                  'estimated_days',
                                  Number(event.target.value),
                                )
                              }
                              className="w-full px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
                            />
                          </label>
                          <label className="block">
                            <span className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                              Jumlah
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={selection.quantity}
                              onChange={(event) =>
                                updateDailyAddon(
                                  addon.id,
                                  'quantity',
                                  Number(event.target.value),
                                )
                              }
                              className="w-full px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-coklat-soft border border-coklat-muda/30 flex items-center justify-between text-sm">
            <span className="text-gray-600">Estimasi Total Sewa</span>
            <span className="font-bold text-rindang-900">
              {formatRupiah(estimatedTotal)}
            </span>
          </div>

          <ShinyButton
            type="submit"
            disabled={
              !hasStock ||
              isSubmitting ||
              isLoadingUnits ||
              Boolean(unitsError) ||
              !activeUnitId
            }
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mengajukan Pemesanan...</span>
              </>
            ) : (
              <span>Konfirmasi Booking Mandiri</span>
            )}
          </ShinyButton>
        </form>
      )}
    </div>
  )
}

export function BookingModal() {
  const { isBookingOpen, bookingSessionKey, bookingDefaults, closeBooking } =
    useBookingStore()

  return (
    <Modal
      isOpen={isBookingOpen}
      onClose={closeBooking}
      labelledBy="booking-modal-title"
      maxWidthClass="max-w-md"
    >
      {isBookingOpen && (
        <BookingModalContent
          key={bookingSessionKey}
          defaults={bookingDefaults}
          onClose={closeBooking}
        />
      )}
    </Modal>
  )
}
