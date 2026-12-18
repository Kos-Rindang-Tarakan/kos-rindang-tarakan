import { describe, expect, test } from 'bun:test'
import {
  formatAddonPriceSuffix,
  formatAddonUnitLabel,
  formatDateId,
  formatDateTimeId,
  formatRupiah,
  getDefaultCheckInDate,
  getMakassarDateString,
  normalizePhoneNumber,
} from '../src/utils/formatters.ts'

describe('formatters', () => {
  test('formatRupiah memformat angka bulat ke format mata uang Rupiah', () => {
    expect(formatRupiah(1_250_000)).toBe('Rp 1.250.000')
    expect(formatRupiah(0)).toBe('Rp 0')
    expect(formatRupiah(99_999.6)).toBe('Rp 100.000')
    expect(formatRupiah(Number.NaN)).toBe('Rp 0')
  })

  test('formatAddonPriceSuffix dan formatAddonUnitLabel memetakan unit DAY dan MONTH', () => {
    expect(formatAddonPriceSuffix('DAY')).toBe('/hari')
    expect(formatAddonPriceSuffix('MONTH')).toBe('/bln')
    expect(formatAddonUnitLabel('DAY')).toBe('Harian')
    expect(formatAddonUnitLabel('MONTH')).toBe('Bulanan')
  })

  test('formatDateId memformat tanggal kalender dan timezone Asia/Makassar dengan benar', () => {
    expect(formatDateId('')).toBe('-')
    expect(formatDateId('not-a-date')).toBe('not-a-date')
    expect(formatDateId('2026-12-01')).toBe('1 Desember 2026')
    // 20:00 UTC == 04:00 hari berikutnya di WITA (+08:00)
    expect(formatDateId('2026-12-01T20:00:00Z')).toBe('2 Desember 2026')
  })

  test('formatDateTimeId memformat tanggal dan jam ke timezone Asia/Makassar', () => {
    expect(formatDateTimeId('')).toBe('-')
    expect(formatDateTimeId('invalid')).toBe('invalid')
    const formatted = formatDateTimeId('2026-12-01T20:30:00Z')
    expect(formatted).toMatch(/2 Des 2026/)
    expect(formatted).toMatch(/04[:.]30/)
  })

  test('normalizePhoneNumber menormalkan awalan 0, +62, dan angka tanpa kode negara', () => {
    expect(normalizePhoneNumber('0812-3456-7890')).toBe('6281234567890')
    expect(normalizePhoneNumber('+62 812 3456 7890')).toBe('6281234567890')
    expect(normalizePhoneNumber('81234567890')).toBe('6281234567890')
    expect(normalizePhoneNumber('   ')).toBe('')
    expect(normalizePhoneNumber('abc-def')).toBe('')
  })

  test('getMakassarDateString dan getDefaultCheckInDate menghasilkan format YYYY-MM-DD konsisten', () => {
    const today = getMakassarDateString(0)
    const threeDaysLater = getMakassarDateString(3)

    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(threeDaysLater).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(getDefaultCheckInDate()).toBe(threeDaysLater)

    const diffDays = Math.round(
      (Date.parse(`${threeDaysLater}T00:00:00Z`) -
        Date.parse(`${today}T00:00:00Z`)) /
        (24 * 60 * 60 * 1000),
    )
    expect(diffDays).toBe(3)
  })
})
