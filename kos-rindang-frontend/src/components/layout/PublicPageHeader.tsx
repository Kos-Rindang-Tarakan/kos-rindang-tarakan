import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PublicPageHeaderProps {
  eyebrow: string
  title: string
  description: string
  actionTo?: string
  actionLabel?: string
  backTo?: string
  backLabel?: string
}

export function PublicPageHeader({
  eyebrow,
  title,
  description,
  actionTo,
  actionLabel,
  backTo = '/',
  backLabel = 'Kembali ke Beranda',
}: PublicPageHeaderProps) {
  return (
    <section className="relative bg-rindang-900 bg-[radial-gradient(circle_at_85%_20%,rgba(27,107,78,0.34)_0%,rgba(9,48,34,0.96)_62%,rgba(5,30,21,1)_100%)] text-white py-9 sm:py-11 border-b border-white/10 overflow-hidden">
      <img
        src="/images/logo-icon-transparent-gold.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none hidden md:block absolute right-10 -bottom-10 w-64 opacity-[0.04]"
      />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="max-w-3xl hero-fade-rise">
          <Link
            to={backTo}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-coklat-emas hover:text-[#ebd09e] transition-colors mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>{backLabel}</span>
          </Link>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-emas mb-1.5">
            {eyebrow}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[38px] font-extrabold leading-[1.14] tracking-tight text-white text-balance">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-50/80 mt-2 max-w-2xl leading-relaxed">
            {description}
          </p>
        </div>

        {actionTo && actionLabel && (
          <Link
            to={actionTo}
            className="btn-shiny-brown group inline-flex items-center justify-center whitespace-nowrap rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold shadow gap-2 shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </section>
  )
}
