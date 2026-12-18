import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { useToastStore } from '../../stores/useToastStore.ts'

export function Toast() {
  const { message, variant, isVisible } = useToastStore()

  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'info'
        ? Info
        : CheckCircle2

  const iconColor =
    variant === 'error'
      ? 'text-rose-400'
      : variant === 'info'
        ? 'text-emerald-300'
        : 'text-coklat-emas'

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 left-5 z-50 bg-rindang-950 text-white px-5 py-3.5 rounded-full shadow-xl border border-coklat-emas/40 flex items-center gap-3 max-w-sm transition-all duration-300 ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-20 opacity-0 pointer-events-none'
      }`}
    >
      <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
      <span className="text-xs font-semibold leading-snug">{message}</span>
    </div>
  )
}
