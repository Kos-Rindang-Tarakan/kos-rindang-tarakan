import type { ReactNode } from 'react'

interface StatusBadgeProps {
  children: ReactNode
  tone?: 'available' | 'hold' | 'neutral' | 'danger' | 'dark'
  className?: string
}

const TONE_STYLES = {
  available: 'text-emerald-700',
  hold: 'text-amber-700',
  neutral: 'text-slate-500',
  danger: 'text-rose-600',
  dark: 'text-rindang-900',
} as const

export function StatusBadge({
  children,
  tone = 'available',
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-bold ${TONE_STYLES[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
