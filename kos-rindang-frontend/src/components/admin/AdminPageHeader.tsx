import type { ReactNode } from 'react'

interface AdminPageHeaderProps {
  eyebrow: string
  title: string
  description?: string
  actions?: ReactNode
}

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 border-b border-rindang-900/10">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
          {eyebrow}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-rindang-900 mt-1">
          {title}
        </h1>
        {description && (
          <p className="text-xs sm:text-sm text-ink-muted mt-1 max-w-2xl">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  )
}
