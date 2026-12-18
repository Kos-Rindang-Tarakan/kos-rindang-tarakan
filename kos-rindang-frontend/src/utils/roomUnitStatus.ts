import type { RoomUnitStatus } from '../types/admin.ts'
import type { UnitAvailability } from '../types/room.ts'

export interface UnitAvailabilityMeta {
  label: string
  shortLabel: string
  badgeClass: string
  dotClass: string
}

export const UNIT_AVAILABILITY_META: Record<
  UnitAvailability,
  UnitAvailabilityMeta
> = {
  available: {
    label: 'Tersedia',
    shortLabel: 'Tersedia',
    badgeClass: 'text-emerald-700',
    dotClass: 'bg-emerald-600',
  },
  soft_held: {
    label: 'Dalam Pemesanan',
    shortLabel: 'Ditahan',
    badgeClass: 'text-amber-700',
    dotClass: 'bg-coklat-muda',
  },
  occupied: {
    label: 'Terisi',
    shortLabel: 'Terisi',
    badgeClass: 'text-slate-500',
    dotClass: 'bg-gray-400',
  },
}

export const ROOM_UNIT_STATUS_META: Record<
  RoomUnitStatus,
  { label: string; badgeClass: string }
> = {
  ACTIVE: {
    label: 'Aktif',
    badgeClass: 'text-emerald-700',
  },
  INACTIVE: {
    label: 'Nonaktif',
    badgeClass: 'text-rose-600',
  },
}
