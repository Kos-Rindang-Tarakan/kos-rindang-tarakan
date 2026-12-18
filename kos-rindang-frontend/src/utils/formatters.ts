import type { AddonPricingUnit } from '../types/room.ts'

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount || 0).toLocaleString('id-ID')}`
}

export function formatAddonPriceSuffix(unit: AddonPricingUnit): string {
  return unit === 'DAY' ? '/hari' : '/bln'
}

export function formatAddonUnitLabel(unit: AddonPricingUnit): string {
  return unit === 'DAY' ? 'Harian' : 'Bulanan'
}

export function formatDateId(dateString: string): string {
  if (!dateString) return '-'
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
  const parsed = new Date(
    isDateOnly ? `${dateString}T00:00:00+08:00` : dateString,
  )
  if (Number.isNaN(parsed.getTime())) return dateString
  return parsed.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Makassar',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatDateTimeId(dateString: string): string {
  if (!dateString) return '-'
  const parsed = new Date(dateString)
  if (Number.isNaN(parsed.getTime())) return dateString
  return parsed.toLocaleString('id-ID', {
    timeZone: 'Asia/Makassar',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function normalizePhoneNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '')
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`
  }
  if (digits.startsWith('62')) {
    return digits
  }
  return digits ? `62${digits}` : ''
}

export function getMakassarDateString(daysAhead = 0): string {
  const target = new Date(Date.now() + daysAhead * 86400000)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target)
  const part = (type: string): string =>
    parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function getDefaultCheckInDate(daysAhead = 3): string {
  return getMakassarDateString(daysAhead)
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fallback below
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  let copied = false
  try {
    copied = document.execCommand('copy')
  } catch {
    copied = false
  }
  document.body.removeChild(textarea)
  return copied
}
