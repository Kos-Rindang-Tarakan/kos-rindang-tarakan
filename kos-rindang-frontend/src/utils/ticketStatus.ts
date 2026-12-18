import type { TicketPriority, TicketStatus } from '../types/admin.ts'

export interface TicketBadgeMeta {
  label: string
  badgeClass: string
}

export const TICKET_PRIORITY_META: Record<TicketPriority, TicketBadgeMeta> = {
  HIGH: {
    label: 'Prioritas Tinggi',
    badgeClass: 'text-rose-600',
  },
  MEDIUM: {
    label: 'Prioritas Sedang',
    badgeClass: 'text-amber-700',
  },
}

const KNOWN_CATEGORY_LABELS: Record<string, string> = {
  keluhan_fasilitas: 'Keluhan Fasilitas',
}

function toTitleCaseWords(value: string): string {
  return value
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

export function getTicketPriorityMeta(
  priority: string | null | undefined,
): TicketBadgeMeta | null {
  const normalized = priority?.trim().toUpperCase()
  if (!normalized) return null

  if (normalized === 'HIGH' || normalized === 'MEDIUM') {
    return TICKET_PRIORITY_META[normalized]
  }

  if (normalized === 'LOW') {
    return {
      label: 'Prioritas Rendah',
      badgeClass: 'text-slate-600',
    }
  }

  return {
    label: toTitleCaseWords(normalized),
    badgeClass: 'text-rindang-900',
  }
}

export function formatTicketCategoryLabel(
  category: string | null | undefined,
): string | null {
  const trimmed = category?.trim()
  if (!trimmed) return null

  const normalizedKey = trimmed.toLowerCase()
  if (KNOWN_CATEGORY_LABELS[normalizedKey]) {
    return KNOWN_CATEGORY_LABELS[normalizedKey]
  }

  return toTitleCaseWords(trimmed)
}

export const TICKET_STATUS_META: Record<TicketStatus, TicketBadgeMeta> = {
  OPEN: {
    label: 'Menunggu Penanganan',
    badgeClass: 'text-amber-700',
  },
  RESOLVED: {
    label: 'Selesai',
    badgeClass: 'text-emerald-700',
  },
}
