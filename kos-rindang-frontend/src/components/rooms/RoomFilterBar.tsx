import type {
  FacilityFilter,
  RoomCatalogFilters,
} from '../../stores/useRoomStore.ts'
import type { Room } from '../../types/room.ts'

interface RoomFilterBarProps {
  rooms: Room[]
  filters: RoomCatalogFilters
  onUpdateFilters: (partial: Partial<RoomCatalogFilters>) => void
}

export function RoomFilterBar({
  rooms,
  filters,
  onUpdateFilters,
}: RoomFilterBarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onUpdateFilters({ roomTypeId: 'all' })}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            filters.roomTypeId === 'all'
              ? 'bg-rindang-900 text-white shadow-sm'
              : 'bg-coklat-soft text-rindang-900 hover:bg-coklat-muda/25'
          }`}
        >
          Semua Tipe ({rooms.length})
        </button>

        {rooms.map((room) => {
          const active = filters.roomTypeId === room.id
          return (
            <button
              key={room.id}
              type="button"
              onClick={() => onUpdateFilters({ roomTypeId: room.id })}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-rindang-900 text-white shadow-sm'
                  : 'bg-coklat-soft text-rindang-900 hover:bg-coklat-muda/25'
              }`}
            >
              {room.name.replace(/^Tipe\s+/i, '')}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-xs">
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rindang-50 border border-rindang-900/10">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Anggaran
          </span>
          <select
            value={filters.maxPrice ? String(filters.maxPrice) : 'all'}
            onChange={(event) => {
              const val = event.target.value
              onUpdateFilters({
                maxPrice: val === 'all' ? null : Number(val),
              })
            }}
            className="bg-transparent font-bold text-rindang-900 focus:outline-none cursor-pointer"
          >
            <option value="all">Semua Harga</option>
            <option value="800000">≤ Rp 800 rb</option>
            <option value="1500000">≤ Rp 1,5 jt</option>
            <option value="2500000">≤ Rp 2,5 jt</option>
          </select>
        </label>

        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rindang-50 border border-rindang-900/10">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Prioritas
          </span>
          <select
            value={filters.facilityPref}
            onChange={(event) =>
              onUpdateFilters({
                facilityPref: event.target.value as FacilityFilter,
              })
            }
            className="bg-transparent font-bold text-rindang-900 focus:outline-none cursor-pointer"
          >
            <option value="all">Semua Fasilitas</option>
            <option value="ac_wifi">AC &amp; WiFi</option>
            <option value="dapur_kulkas">Dapur &amp; Kulkas</option>
            <option value="hemat_listrik">Listrik Gratis</option>
          </select>
        </label>

        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rindang-50 border border-rindang-900/10 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filters.availableOnly}
            onChange={(event) =>
              onUpdateFilters({ availableOnly: event.target.checked })
            }
            className="accent-rindang-900 w-3.5 h-3.5"
          />
          <span className="font-semibold text-rindang-900">Hanya Tersedia</span>
        </label>
      </div>
    </div>
  )
}
