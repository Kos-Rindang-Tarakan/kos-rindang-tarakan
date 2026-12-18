import { AlertCircle, Check, Loader2, Minus, Plus } from 'lucide-react'
import { useEffect } from 'react'
import { useRoomStore } from '../../stores/useRoomStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'
import { formatRupiah } from '../../utils/formatters.ts'

export function RoomComparisonTable() {
  const {
    rooms,
    compareIds,
    comparison,
    isLoadingComparison: isLoading,
    comparisonError: errorMessage,
    toggleCompareId,
    fetchRoomComparison,
  } = useRoomStore()
  const showToast = useToastStore((state) => state.showToast)

  const compareKey = compareIds.join(',')

  useEffect(() => {
    if (compareIds.length < 2) return
    void fetchRoomComparison(compareIds)
  }, [compareKey, compareIds, fetchRoomComparison])

  const handleToggle = (roomId: string) => {
    const updated = toggleCompareId(roomId)
    if (!updated) {
      showToast('Pilih minimal 2 dan maksimal 3 tipe kamar untuk dibandingkan.', 'info')
    }
  }

  return (
    <section
      id="perbandingan"
      className="py-14 sm:py-16 bg-rindang-50 border-t border-rindang-900/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua mb-1.5">
              PERBANDINGAN FASILITAS &amp; UTILITAS
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-rindang-900 leading-[1.15] tracking-tight">
              Bandingkan Spesifikasi Antar Tipe
            </h2>
            <p className="text-xs text-gray-600 mt-1">
              Pilih 2 hingga 3 tipe kamar untuk melihat matriks fasilitas secara
              berdampingan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="text-gray-500 mr-1">Tampilkan:</span>
            {rooms.map((room) => {
              const active = compareIds.includes(room.id)
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => handleToggle(room.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border transition-colors cursor-pointer ${
                    active
                      ? 'border-rindang-900 bg-rindang-900 text-white'
                      : 'border-rindang-900/20 bg-white text-rindang-900 hover:bg-rindang-100'
                  }`}
                >
                  {active ? (
                    <Check className="w-3.5 h-3.5 text-coklat-emas" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>{room.name.replace(/^Tipe\s+/i, '')}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card overflow-x-auto">
          {rooms.length < 2 ? (
            <div className="p-10 text-center text-xs font-medium text-ink-muted">
              Perbandingan membutuhkan minimal 2 tipe kamar yang tersedia.
            </div>
          ) : isLoading && !comparison ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
              <Loader2 className="w-4 h-4 animate-spin text-coklat-tua" />
              <span>Memuat matriks perbandingan...</span>
            </div>
          ) : errorMessage && !comparison ? (
            <div className="p-10 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
              <p className="text-xs font-semibold text-rose-700">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => void fetchRoomComparison(compareIds)}
                className="px-4 py-2 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer"
              >
                Muat Ulang
              </button>
            </div>
          ) : comparison ? (
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead className="bg-rindang-100/70 border-b border-rindang-900/10">
                <tr>
                  <th className="py-4 px-5 text-xs font-bold uppercase tracking-wider text-rindang-900/70 w-56">
                    Spesifikasi &amp; Fasilitas
                  </th>
                  {comparison.rooms.map((room) => (
                    <th key={room.id} className="py-4 px-5">
                      <div className="font-display text-lg font-extrabold text-rindang-900">
                        {room.name}
                      </div>
                      <div className="text-sm font-bold text-coklat-tua mt-0.5">
                        {formatRupiah(room.monthly_price)}{' '}
                        <span className="text-xs font-normal text-gray-500">
                          /bln
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-sm">
                <tr className="hover:bg-rindang-50">
                  <td className="py-3.5 px-5 font-semibold text-rindang-900">
                    Stok Tersedia Real-Time
                  </td>
                  {comparison.rooms.map((room) => (
                    <td key={room.id} className="py-3.5 px-5">
                      <span
                        className={`text-xs font-bold ${
                          room.available_stock > 0
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {room.available_stock} unit tersedia
                      </span>
                    </td>
                  ))}
                </tr>

                {comparison.all_features.map((feature) => (
                  <tr key={feature} className="hover:bg-rindang-50">
                    <td className="py-3.5 px-5 font-semibold text-rindang-900">
                      {feature}
                    </td>
                    {comparison.rooms.map((room) => {
                      const hasFeature = Boolean(room.feature_matrix[feature])
                      return (
                        <td key={room.id} className="py-3.5 px-5">
                          {hasFeature ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rindang-700">
                              <Check className="w-4 h-4" />
                              <span>Tersedia</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                              <Minus className="w-4 h-4" />
                              <span>Tidak termasuk</span>
                            </span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      </div>
    </section>
  )
}
