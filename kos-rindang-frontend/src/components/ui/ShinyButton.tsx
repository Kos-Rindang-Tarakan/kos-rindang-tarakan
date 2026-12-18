import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ShinyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  rounded?: 'lg' | 'full'
  size?: 'sm' | 'md' | 'lg'
}

const SIZE_STYLES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-xs sm:text-sm',
  lg: 'px-7 py-3.5 text-xs sm:text-sm',
} as const

export function ShinyButton({
  children,
  rounded = 'lg',
  size = 'md',
  className = '',
  disabled,
  type = 'button',
  ...props
}: ShinyButtonProps) {
  const radiusClass = rounded === 'full' ? 'rounded-full' : 'rounded-lg'
  const baseClass = disabled
    ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
    : 'btn-shiny-brown shadow focus:outline-none focus:ring-2 focus:ring-coklat-muda/50 cursor-pointer'

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold ${radiusClass} ${SIZE_STYLES[size]} ${baseClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
