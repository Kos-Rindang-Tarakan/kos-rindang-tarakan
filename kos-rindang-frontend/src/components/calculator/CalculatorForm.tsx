import type { Addon, DailyAddonSelection, Room } from '../../types/room.ts'
import {
  formatAddonPriceSuffix,
  formatRupiah,
} from '../../utils/formatters.ts'

interface CalculatorFormProps {
  rooms: Room[]
  addons: Addon[]
  selectedRoomId: string
  durationMonths: number
  isDurationValid: boolean
  selectedAddonIds: string[]
  selectedDailyAddons: DailyAddonSelection[]
  onRoomChange: (roomId: string) => void
  onDurationChange: (duration: number) => void
  onToggleAddon: (addonId: string) => void
  onToggleDailyAddon: (addonId: string) => void
  onUpdateDailyAddon: (
    addonId: string,
    field: 'estimated_days' | 'quantity',
    value: number,
  ) => void
}

export function CalculatorForm({
  rooms,
  addons,
  selectedRoomId,
  durationMonths,
  isDurationValid,
  selectedAddonIds,
  selectedDailyAddons,
  onRoomChange,
  onDurationChange,
  onToggleAddon,
  onToggleDailyAddon,
  onUpdateDailyAddon,
}: CalculatorFormProps) {
  const monthlyAddons = addons.filter((addon) => addon.pricing_unit === 'MONTH')
  const dailyAddons = addons.filter((addon) => addon.pricing_unit === 'DAY')

  return (
    <div className="bg-white border border-rindang-900/10 rounded-3xl p-6 sm:p-7 space-y-5 shadow-card">
      <div className="pb-3 border-b border-gray-100">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-coklat-tua">
          SIMULASI BIAYA SEWA
        </p>
        <h2 className="font-display text-lg font-extrabold text-rindang-900 mt-0.5">
          Pilih Tipe Kamar, Durasi &amp; Add-ons
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="calcRoomSelect"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Pilih Tipe Kamar
          </label>
          <select
            id="calcRoomSelect"
            value={selectedRoomId}
            onChange={(event) => onRoomChange(event.target.value)}
            className="w-full h-[46px] px-3.5 rounded-xl bg-rindang-50 border border-rindang-900/15 text-xs sm:text-sm font-semibold text-rindang-900 truncate focus:outline-none focus:border-coklat-muda"
          >
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name} ({formatRupiah(room.monthly_price)}/bln)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="calcDurationInput"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Durasi Sewa (Bulan)
          </label>
          <input
            type="number"
            id="calcDurationInput"
            value={durationMonths}
            min={1}
            max={24}
            onChange={(event) => onDurationChange(Number(event.target.value))}
            className="w-full h-[46px] px-4 rounded-xl bg-rindang-50 border border-rindang-900/15 text-sm font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
          />
          {!isDurationValid && (
            <p className="text-xs text-rose-600 font-medium mt-1">
              Durasi sewa harus bilangan bulat antara 1 hingga 24 bulan.
            </p>
          )}
        </div>
      </div>

      {monthlyAddons.length > 0 && (
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-2">
            Fasilitas Tambahan Bulanan (Add-ons)
          </span>
          <div className="space-y-2">
            {monthlyAddons.map((addon) => {
              const checked = selectedAddonIds.includes(addon.id)
              return (
                <label
                  key={addon.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-coklat-soft border-coklat-muda'
                      : 'bg-rindang-50 border-rindang-900/10 hover:border-coklat-muda/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleAddon(addon.id)}
                      className="accent-coklat-muda w-4 h-4"
                    />
                    <span className="text-xs font-semibold text-rindang-900 truncate">
                      {addon.name}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-coklat-tua shrink-0">
                    +{formatRupiah(addon.price)}
                    {formatAddonPriceSuffix(addon.pricing_unit)}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      )}

      {dailyAddons.length > 0 && (
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-2">
            Fasilitas Tambahan Harian (Add-ons Per Hari)
          </span>
          <div className="space-y-2.5">
            {dailyAddons.map((addon) => {
              const selection = selectedDailyAddons.find(
                (item) => item.addon_id === addon.id,
              )
              const checked = Boolean(selection)

              return (
                <div
                  key={addon.id}
                  className={`rounded-xl border transition-colors ${
                    checked
                      ? 'bg-coklat-soft border-coklat-muda'
                      : 'bg-rindang-50 border-rindang-900/10 hover:border-coklat-muda/50'
                  }`}
                >
                  <label className="flex items-center justify-between gap-3 p-3 cursor-pointer">
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleDailyAddon(addon.id)}
                        className="accent-coklat-muda w-4 h-4"
                      />
                      <span className="text-xs font-semibold text-rindang-900 truncate">
                        {addon.name}
                      </span>
                    </span>
                    <span className="text-xs font-bold text-coklat-tua shrink-0">
                      +{formatRupiah(addon.price)}
                      {formatAddonPriceSuffix(addon.pricing_unit)}
                    </span>
                  </label>

                  {selection && (
                    <div className="px-3 pb-3 pt-1 border-t border-coklat-muda/25 grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-rindang-900/70 mb-1">
                          Estimasi Hari
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={365}
                          value={selection.estimated_days}
                          onChange={(event) =>
                            onUpdateDailyAddon(
                              addon.id,
                              'estimated_days',
                              Number(event.target.value),
                            )
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-rindang-900/15 text-xs font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-rindang-900/70 mb-1">
                          Jumlah Unit
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={selection.quantity}
                          onChange={(event) =>
                            onUpdateDailyAddon(
                              addon.id,
                              'quantity',
                              Number(event.target.value),
                            )
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-rindang-900/15 text-xs font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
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
    </div>
  )
}
