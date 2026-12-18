import { Loader2, Search } from 'lucide-react'
import type { FormEvent } from 'react'
import { IS_MOCK_MODE } from '../../config/siteConfig.ts'
import { ShinyButton } from '../ui/ShinyButton.tsx'

const SAMPLE_MOCK_CODES = [
  { code: 'KRT-20261205-009', label: 'Menunggu Konfirmasi' },
  { code: 'KRT-20261120-004', label: 'Disetujui' },
  { code: 'KRT-20261110-003', label: 'Selesai (Bisa Ulasan)' },
] as const

interface BookingSearchFormProps {
  codeInput: string
  isLoading: boolean
  onCodeChange: (value: string) => void
  onSubmit: (code: string) => void
}

export function BookingSearchForm({
  codeInput,
  isLoading,
  onCodeChange,
  onSubmit,
}: BookingSearchFormProps) {
  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!codeInput.trim()) return
    onSubmit(codeInput.trim())
  }

  return (
    <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 sm:p-7 space-y-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
          CEK KODE PEMESANAN
        </p>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-rindang-900 mt-1">
          Masukkan Kode Booking Anda
        </h2>
      </div>

      <form
        onSubmit={handleFormSubmit}
        className="flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={codeInput}
            onChange={(event) => onCodeChange(event.target.value)}
            placeholder="Contoh: KRT-20261205-009"
            required
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 text-sm font-semibold text-rindang-900 placeholder:text-gray-400 focus:outline-none focus:border-coklat-muda uppercase"
          />
        </div>
        <ShinyButton type="submit" disabled={isLoading || !codeInput.trim()}>
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Mencari...</span>
            </>
          ) : (
            <span>Lacak Status</span>
          )}
        </ShinyButton>
      </form>

      {IS_MOCK_MODE && (
        <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-ink-muted font-medium">
            Contoh kode uji (Mode Mock):
          </span>
          {SAMPLE_MOCK_CODES.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => {
                onCodeChange(item.code)
                onSubmit(item.code)
              }}
              className="px-3 py-1 rounded-full bg-coklat-soft text-coklat-tua font-semibold hover:bg-coklat-muda hover:text-white transition-colors cursor-pointer"
            >
              {item.code} ({item.label})
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
