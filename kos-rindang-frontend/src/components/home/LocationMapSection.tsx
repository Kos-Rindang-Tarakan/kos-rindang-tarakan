import { SITE_CONFIG } from '../../config/siteConfig.ts'

export function LocationMapSection() {
  return (
    <section
      id="lokasi"
      aria-label="Peta Lokasi Kos Rindang Tarakan"
      className="relative w-full border-t border-rindang-900/15 bg-rindang-100"
    >
      <div className="w-full h-[380px] sm:h-[440px] lg:h-[460px]">
        <iframe
          title="Peta Lokasi Kos Rindang Tarakan di Google Maps"
          src={SITE_CONFIG.googleMapsEmbedUrl}
          className="block w-full h-full border-0"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          loading="lazy"
        />
      </div>
    </section>
  )
}
