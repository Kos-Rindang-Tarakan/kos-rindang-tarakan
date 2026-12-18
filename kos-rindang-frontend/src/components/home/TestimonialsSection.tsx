import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Star,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SITE_CONFIG } from '../../config/siteConfig.ts'
import googleReviewsData from '../../data/googleReviews.json'
import type { GoogleReviewItem } from '../../types/testimonial.ts'

const GOOGLE_REVIEWS = googleReviewsData as GoogleReviewItem[]

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [failedAvatarIds, setFailedAvatarIds] = useState<
    Record<string, boolean>
  >({})
  const [trustCount, setTrustCount] = useState<number>(
    SITE_CONFIG.activeTenantsCount,
  )

  const sectionRef = useRef<HTMLElement | null>(null)
  const dragStartXRef = useRef<number | null>(null)
  const didSwipeRef = useRef(false)
  const hasAnimatedCountRef = useRef(false)

  const goToIndex = useCallback((nextIndex: number) => {
    setActiveIndex(
      (nextIndex + GOOGLE_REVIEWS.length) % GOOGLE_REVIEWS.length,
    )
  }, [])

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % GOOGLE_REVIEWS.length)
  }, [])

  const goPrev = useCallback(() => {
    setActiveIndex(
      (prev) => (prev - 1 + GOOGLE_REVIEWS.length) % GOOGLE_REVIEWS.length,
    )
  }, [])

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (prefersReducedMotion || isPaused) return

    const timer = window.setInterval(goNext, 5500)
    return () => window.clearInterval(timer)
  }, [isPaused, goNext])

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (prefersReducedMotion || !sectionRef.current) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          !hasAnimatedCountRef.current &&
          entries.some((entry) => entry.isIntersecting)
        ) {
          hasAnimatedCountRef.current = true
          const target = SITE_CONFIG.activeTenantsCount
          const duration = 900
          const start = performance.now()

          const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 3)
            setTrustCount(Math.max(1, Math.round(eased * target)))
            if (progress < 1) {
              requestAnimationFrame(tick)
            }
          }

          requestAnimationFrame(tick)
          observer.disconnect()
        }
      },
      { threshold: 0.35 },
    )

    observer.observe(sectionRef.current)
    return () => observer.disconnect()
  }, [])

  const currentItem = GOOGLE_REVIEWS[activeIndex] ?? GOOGLE_REVIEWS[0]
  const shouldShowAvatarImg =
    Boolean(currentItem.avatarUrl) && !failedAvatarIds[currentItem.id]

  return (
    <section
      ref={sectionRef}
      id="testimoni"
      aria-label="Ulasan Penghuni Kos Rindang Tarakan di Google Maps"
      className="relative overflow-hidden py-14 sm:py-16 lg:py-12 lg:min-h-[calc(100vh-74px)] flex flex-col justify-center bg-rindang-50 border-t border-rindang-900/10"
    >
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="w-full lg:w-[50%] xl:w-[48%] flex flex-col items-start">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua mb-3">
            ULASAN GOOGLE MAPS
          </p>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-rindang-900 leading-[1.14] tracking-tight">
            Cerita Nyata. Kenyamanan Terbukti.
          </h2>

          <p className="mt-3.5 mb-7 text-sm sm:text-[15px] text-ink-muted leading-relaxed max-w-lg">
            Cuplikan ulasan asli penghuni Kos Rindang Tarakan langsung dari
            Google Maps (rating{' '}
            <strong className="text-rindang-900">4,9 / 5</strong>). Klik
            ulasan di bawah untuk melihatnya langsung di Google Maps.
          </p>

          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Ulasan penghuni Kos Rindang Tarakan dari Google Maps"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onPointerDown={(event) => {
              dragStartXRef.current = event.clientX
              didSwipeRef.current = false
            }}
            onPointerUp={(event) => {
              if (dragStartXRef.current === null) return
              const deltaX = event.clientX - dragStartXRef.current
              dragStartXRef.current = null
              if (Math.abs(deltaX) > 40) {
                didSwipeRef.current = true
                if (deltaX < 0) goNext()
                else goPrev()
              }
            }}
            onPointerCancel={() => {
              dragStartXRef.current = null
              didSwipeRef.current = false
            }}
            className="w-full bg-white rounded-2xl border border-rindang-900/10 hover:border-coklat-muda/50 transition-colors shadow-[0_14px_36px_rgba(9,48,34,0.06)] p-6 sm:p-8 min-h-[268px] flex flex-col justify-between relative overflow-hidden touch-pan-y select-none"
          >
            <a
              href={currentItem.reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => {
                if (didSwipeRef.current) {
                  event.preventDefault()
                  didSwipeRef.current = false
                }
              }}
              aria-label={`Buka ulasan ${currentItem.authorName} di Google Maps Review`}
              className="group/review block focus:outline-none cursor-pointer"
            >
              <div
                aria-live="polite"
                className="transition-opacity duration-300"
              >
                <div className="flex items-center gap-4">
                  {shouldShowAvatarImg ? (
                    <img
                      src={currentItem.avatarUrl}
                      alt={`Foto profil ${currentItem.authorName}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedAvatarIds((prev) =>
                          prev[currentItem.id]
                            ? prev
                            : { ...prev, [currentItem.id]: true },
                        )
                      }
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover shrink-0 border border-rindang-900/10 shadow-sm bg-white"
                    />
                  ) : (
                    <div
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-rindang-800 to-rindang-950 border-2 border-coklat-emas/50 text-coklat-emas font-display font-extrabold text-lg sm:text-xl flex items-center justify-center shrink-0 shadow-sm"
                      aria-hidden="true"
                    >
                      {currentItem.initials}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="font-display text-rindang-900 group-hover/review:text-coklat-tua transition-colors font-bold text-base sm:text-lg leading-snug truncate">
                      {currentItem.authorName}
                    </h3>
                    <p className="text-ink-muted text-xs sm:text-[13px] font-medium mt-0.5 truncate">
                      Ulasan Google Maps · {currentItem.publishedAtLabel}
                    </p>
                    <div
                      className="flex items-center gap-1 mt-1.5"
                      aria-label={`${currentItem.rating} dari 5 bintang`}
                    >
                      {Array.from({ length: 5 }, (_, starIdx) => (
                        <Star
                          key={starIdx}
                          className={`w-4 h-4 ${
                            starIdx < currentItem.rating
                              ? 'text-coklat-emas fill-coklat-emas'
                              : 'text-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <blockquote className="mt-5 text-ink text-sm sm:text-[15px] leading-[1.7] font-normal whitespace-pre-line">
                  {currentItem.quote}
                </blockquote>
              </div>
            </a>

            <div className="mt-5 pt-3.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <a
                href={SITE_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-ink-muted hover:text-rindang-900 font-semibold transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-coklat-tua shrink-0" />
                <span>Dilansir dari Google Maps Review</span>
              </a>

              <a
                href={currentItem.reviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-rindang-900 hover:text-coklat-tua transition-colors"
              >
                <span>Lihat Ulasan Asli</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>

          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="w-full mt-5 flex items-center justify-between"
          >
            <button
              type="button"
              onClick={goPrev}
              aria-label="Ulasan sebelumnya"
              className="w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-white border border-rindang-900/15 text-rindang-900 hover:bg-rindang-900 hover:border-rindang-900 hover:text-white hover:shadow-md active:scale-95 inline-flex items-center justify-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-coklat-muda cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div
              className="flex items-center gap-1"
              role="tablist"
              aria-label="Pilih ulasan Google Maps"
            >
              {GOOGLE_REVIEWS.map((item, idx) => {
                const isActive = idx === activeIndex
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Lihat ulasan ${idx + 1} dari ${GOOGLE_REVIEWS.length}`}
                    onClick={() => goToIndex(idx)}
                    className="p-1.5 rounded-full focus:outline-none focus:ring-2 focus:ring-coklat-muda cursor-pointer"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-200 ${
                        isActive
                          ? 'w-6 bg-rindang-900'
                          : 'w-2 bg-rindang-900/20 hover:bg-rindang-900/45'
                      }`}
                    />
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Ulasan berikutnya"
              className="w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-white border border-rindang-900/15 text-rindang-900 hover:bg-rindang-900 hover:border-rindang-900 hover:text-white hover:shadow-md active:scale-95 inline-flex items-center justify-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-coklat-muda cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-10 px-4 sm:px-6 lg:mt-0 lg:px-0 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[46%] xl:w-[47%] flex items-center justify-center lg:justify-end pointer-events-none">
        <div className="relative w-full max-w-[580px] lg:max-w-[680px] aspect-[600/540] [container-type:inline-size] overflow-clip rounded-r-3xl lg:rounded-none select-none pointer-events-auto">
          <svg
            className="w-full h-full block"
            viewBox="0 0 600 540"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Fasad utama kompleks hunian Kos Rindang Tarakan"
          >
            <defs>
              <linearGradient
                id="testiAmbientArcGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#dfe9e4" stopOpacity="0.78" />
                <stop offset="55%" stopColor="#e9f2ee" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#f7faf8" stopOpacity="0" />
              </linearGradient>

              <linearGradient
                id="testiLeafGrad"
                x1="15%"
                y1="10%"
                x2="85%"
                y2="95%"
              >
                <stop offset="0%" stopColor="#051E15" />
                <stop offset="55%" stopColor="#093022" />
                <stop offset="100%" stopColor="#114D37" />
              </linearGradient>

              <linearGradient
                id="testiFallbackGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#093022" />
                <stop offset="55%" stopColor="#114D37" />
                <stop offset="100%" stopColor="#8F6632" />
              </linearGradient>

              <clipPath id="testiPhotoClip">
                <path d="M 600,0 L 175,0 C 72,0 24,105 24,242 C 24,338 56,390 128,412 C 186,430 220,468 258,540 L 600,540 Z" />
              </clipPath>
            </defs>

            <path
              d="M 178,0 C 60,0 4,110 4,250 C 4,368 48,472 132,540 L 160,540 C 82,472 32,366 32,248 C 32,114 82,14 182,14 Z"
              fill="url(#testiAmbientArcGrad)"
            />

            <g clipPath="url(#testiPhotoClip)">
              <rect
                x="0"
                y="0"
                width="600"
                height="540"
                fill="url(#testiFallbackGrad)"
              />
              <image
                href="/images/fasad-utama-kompleks-kos-rindang.jpg"
                x="0"
                y="0"
                width="600"
                height="540"
                preserveAspectRatio="xMidYMid slice"
              />
              <rect
                x="0"
                y="0"
                width="600"
                height="540"
                fill="url(#testiFallbackGrad)"
                opacity="0.10"
              />
            </g>

            <path
              d="M 36,382 C 56,416 94,428 134,440 C 178,454 204,488 228,540 L 146,540 C 72,540 32,482 36,382 Z"
              fill="url(#testiLeafGrad)"
            />
          </svg>

          <div
            className="absolute w-[45%] aspect-square right-[10%] -bottom-[14%] rounded-full bg-[radial-gradient(circle_at_35%_25%,#114D37_0%,#093022_60%,#051E15_100%)] shadow-[0_18px_40px_rgba(5,30,21,0.28)] flex flex-col items-center justify-start text-center pt-[7.2cqw] px-[3cqw] z-10"
            aria-label={`Dipercaya oleh ${SITE_CONFIG.activeTenantsCount}+ Penghuni Aktif`}
          >
            <Users className="w-[6.2cqw] h-[6.2cqw] text-coklat-emas mb-[1.4cqw] shrink-0" />
            <span className="text-white/90 text-[length:2.55cqw] font-medium leading-tight tracking-[0.01em]">
              Dipercaya oleh
            </span>
            <span className="font-display text-white text-[length:6.3cqw] font-extrabold leading-[1.12] tracking-tight my-[0.5cqw] tabular-nums">
              {trustCount}+
            </span>
            <span className="text-white/85 text-[length:2.45cqw] font-normal leading-tight">
              Penghuni Aktif
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
