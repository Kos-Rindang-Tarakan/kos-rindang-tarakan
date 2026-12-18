export const SITE_CANONICAL_ORIGIN = 'https://www.kosrindangtarakan.web.id'
export const SITE_NAME = 'Kos Rindang Tarakan'
export const SITE_OG_LOCALE = 'id_ID'
export const SITE_CONTACT_PHONE = '+62-822-5669-9705'
export const SITE_MAPS_URL = 'https://maps.app.goo.gl/HHKk9fqY3f4UV3zp6'
export const SITE_GEO = {
  latitude: 3.315484,
  longitude: 117.6015712,
} as const
export const SITE_OG_IMAGE_WIDTH = 1280
export const SITE_OG_IMAGE_HEIGHT = 720
export const SITE_OG_IMAGE_TYPE = 'image/jpeg'

export const SEO_HEAD_START_MARKER = '<!-- SEO_HEAD_START -->'
export const SEO_HEAD_END_MARKER = '<!-- SEO_HEAD_END -->'

const DEFAULT_IMAGE_PATH = '/images/fasad-utama-kompleks-kos-rindang.jpg'
const DEFAULT_IMAGE_ALT =
  'Fasad utama kompleks hunian asri Kos Rindang Tarakan, Kalimantan Utara'
const INDEXABLE_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
const NOINDEX_ROBOTS = 'noindex, nofollow'

export interface RouteSeoDefinition {
  path: string
  outputFile?: string
  title: string
  description: string
  keywords: string
  imagePath: string
  imageAlt: string
  robots: string
  ogType: 'website'
  includeInSitemap: boolean
  sitemapPriority?: string
  sitemapChangefreq?: 'daily' | 'weekly' | 'monthly'
  breadcrumbLabel?: string
}

export interface ResolvedRouteSeo extends RouteSeoDefinition {
  canonicalPath: string
  canonicalUrl: string
  imageUrl: string
  isIndexable: boolean
  jsonLd: Record<string, unknown> | null
}

export const ROUTE_SEO_LIST: readonly RouteSeoDefinition[] = [
  {
    path: '/',
    outputFile: 'index.html',
    title: 'Kos Rindang Tarakan — Hunian Kos Nyaman, Asri & Siap Huni',
    description:
      'Hunian kos bulanan yang tenang, bersih, dan asri di Tarakan, Kalimantan Utara. Pilih unit kamar Ekonomi, Deluxe, atau Exclusive mulai Rp 750 rb/bln dan pesan mandiri online.',
    keywords:
      'kos tarakan, kost tarakan, kos rindang tarakan, kos bulanan tarakan, sewa kos tarakan, kos ac wifi tarakan, kos eksklusif tarakan, kos kalimantan utara',
    imagePath: DEFAULT_IMAGE_PATH,
    imageAlt: DEFAULT_IMAGE_ALT,
    robots: INDEXABLE_ROBOTS,
    ogType: 'website',
    includeInSitemap: true,
    sitemapPriority: '1.0',
    sitemapChangefreq: 'daily',
    breadcrumbLabel: 'Beranda',
  },
  {
    path: '/kamar',
    outputFile: 'kamar.html',
    title: 'Katalog Tipe Kamar & Stok Unit Real-Time | Kos Rindang Tarakan',
    description:
      'Bandingkan fasilitas dan cek nomor unit tersedia untuk kamar Ekonomi (Rp 750 rb/bln), Deluxe (Rp 1,25 jt/bln), dan Exclusive (Rp 2 jt/bln) di Kos Rindang Tarakan.',
    keywords:
      'harga kos tarakan, kamar kos tarakan, tipe kamar kos rindang, kos ac kamar mandi dalam tarakan, kos exclusive tarakan, cek kamar kosong kos tarakan',
    imagePath: '/images/eksterior-gedung-balkon-parkir-motor.jpg',
    imageAlt:
      'Eksterior bangunan dua lantai, balkon, dan area parkir motor Kos Rindang Tarakan',
    robots: INDEXABLE_ROBOTS,
    ogType: 'website',
    includeInSitemap: true,
    sitemapPriority: '0.9',
    sitemapChangefreq: 'daily',
    breadcrumbLabel: 'Katalog Kamar',
  },
  {
    path: '/rekomendasi',
    outputFile: 'rekomendasi.html',
    title: 'Rekomendasi Tipe Kamar AI | Kos Rindang Tarakan',
    description:
      'Temukan tipe kamar Ekonomi, Deluxe, atau Exclusive yang paling cocok dengan profil pekerjaan, usia, jarak kerja, dan preferensi fasilitas Anda lewat rekomendasi AI Kos Rindang Tarakan.',
    keywords:
      'rekomendasi kamar kos tarakan, pilih tipe kamar kos tarakan, rekomendasi ai kos rindang, kos tarakan sesuai profil',
    imagePath: '/images/kamar-exclusive-interior.jpg',
    imageAlt:
      'Interior kamar Exclusive dengan dapur mini Kos Rindang Tarakan',
    robots: INDEXABLE_ROBOTS,
    ogType: 'website',
    includeInSitemap: true,
    sitemapPriority: '0.8',
    sitemapChangefreq: 'weekly',
    breadcrumbLabel: 'Rekomendasi Kamar',
  },
  {
    path: '/kalkulator',
    outputFile: 'kalkulator.html',
    title: 'Kalkulator Estimasi Biaya Sewa & Add-ons | Kos Rindang Tarakan',
    description:
      'Simulasikan estimasi biaya sewa kos bulanan 1–24 bulan lengkap dengan fasilitas tambahan harian dan bulanan secara transparan di Kos Rindang Tarakan.',
    keywords:
      'kalkulator biaya kos tarakan, estimasi sewa kos bulanan tarakan, simulasi harga kos tarakan, kos rindang tarakan',
    imagePath: '/images/eksterior-fasad-unit-teras-dua-lantai.jpg',
    imageAlt: 'Fasad unit teras dua lantai hunian Kos Rindang Tarakan',
    robots: INDEXABLE_ROBOTS,
    ogType: 'website',
    includeInSitemap: true,
    sitemapPriority: '0.8',
    sitemapChangefreq: 'weekly',
    breadcrumbLabel: 'Kalkulator Biaya',
  },
  {
    path: '/lacak-booking',
    outputFile: 'lacak-booking.html',
    title: 'Lacak Status Booking & Ulasan Penghuni | Kos Rindang Tarakan',
    description:
      'Cek progres pemesanan kamar mandiri menggunakan kode booking Anda hingga konfirmasi admin dan kirimkan ulasan pasca-sewa di Kos Rindang Tarakan.',
    keywords:
      'lacak booking kos rindang tarakan, cek status pemesanan kamar kos tarakan, ulasan penghuni kos rindang',
    imagePath: DEFAULT_IMAGE_PATH,
    imageAlt: DEFAULT_IMAGE_ALT,
    robots: INDEXABLE_ROBOTS,
    ogType: 'website',
    includeInSitemap: true,
    sitemapPriority: '0.7',
    sitemapChangefreq: 'weekly',
    breadcrumbLabel: 'Lacak Booking',
  },
  {
    path: '/login',
    outputFile: 'login.html',
    title: 'Masuk Akun | Kos Rindang Tarakan',
    description:
      'Portal masuk akun terdaftar untuk pengelolaan properti dan status pemesanan hunian Kos Rindang Tarakan.',
    keywords: 'login kos rindang tarakan',
    imagePath: DEFAULT_IMAGE_PATH,
    imageAlt: DEFAULT_IMAGE_ALT,
    robots: NOINDEX_ROBOTS,
    ogType: 'website',
    includeInSitemap: false,
  },
] as const

export const STATIC_HTML_ROUTES = ROUTE_SEO_LIST.filter(
  (route): route is RouteSeoDefinition & { outputFile: string } =>
    typeof route.outputFile === 'string' && route.outputFile !== 'index.html',
)

export const SITEMAP_ROUTES = ROUTE_SEO_LIST.filter(
  (route) => route.includeInSitemap,
)

export function normalizeSeoPathname(pathname: string): string {
  const withoutHash = pathname.split('#')[0] ?? '/'
  const withoutQuery = withoutHash.split('?')[0] ?? '/'
  const trimmed = withoutQuery.trim()
  if (!trimmed || trimmed === '/') return '/'
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  const normalized = withLeadingSlash.replace(/\/+$/, '')
  return normalized || '/'
}

export function toAbsoluteSiteUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${SITE_CANONICAL_ORIGIN}${cleanPath}`
}

export function buildLodgingJsonLd(
  routeContext?: Pick<
    ResolvedRouteSeo,
    'canonicalPath' | 'canonicalUrl' | 'title' | 'description' | 'imageUrl' | 'breadcrumbLabel'
  >,
): Record<string, unknown> {
  const homeUrl = `${SITE_CANONICAL_ORIGIN}/`
  const lodgingId = `${SITE_CANONICAL_ORIGIN}/#lodging`
  const websiteId = `${SITE_CANONICAL_ORIGIN}/#website`
  const targetUrl = routeContext?.canonicalUrl ?? homeUrl
  const targetPath = routeContext?.canonicalPath ?? '/'
  const targetTitle =
    routeContext?.title ?? ROUTE_SEO_LIST[0].title
  const targetDescription =
    routeContext?.description ?? ROUTE_SEO_LIST[0].description
  const targetImageUrl =
    routeContext?.imageUrl ?? toAbsoluteSiteUrl(DEFAULT_IMAGE_PATH)

  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Beranda',
      item: homeUrl,
    },
  ]

  if (targetPath !== '/' && routeContext?.breadcrumbLabel) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: routeContext.breadcrumbLabel,
      item: targetUrl,
    })
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LodgingBusiness',
        '@id': lodgingId,
        name: SITE_NAME,
        alternateName: 'Kos Rindang',
        description:
          'Hunian kos bulanan yang tenang, bersih, dan asri untuk pekerja kantoran dan profesional di Tarakan, Kalimantan Utara.',
        url: homeUrl,
        logo: toAbsoluteSiteUrl('/images/logo-icon-square-512.png'),
        image: [
          toAbsoluteSiteUrl('/images/fasad-utama-kompleks-kos-rindang.jpg'),
          toAbsoluteSiteUrl('/images/eksterior-gedung-balkon-parkir-motor.jpg'),
          toAbsoluteSiteUrl('/images/eksterior-fasad-unit-teras-dua-lantai.jpg'),
        ],
        telephone: SITE_CONTACT_PHONE,
        priceRange: 'Rp 750.000 - Rp 2.000.000',
        currenciesAccepted: 'IDR',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Tarakan',
          addressRegion: 'Kalimantan Utara',
          addressCountry: 'ID',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: SITE_GEO.latitude,
          longitude: SITE_GEO.longitude,
        },
        hasMap: SITE_MAPS_URL,
        areaServed: {
          '@type': 'City',
          name: 'Tarakan',
        },
        amenityFeature: [
          {
            '@type': 'LocationFeatureSpecification',
            name: 'Wi-Fi Gratis',
            value: true,
          },
          {
            '@type': 'LocationFeatureSpecification',
            name: 'AC',
            value: true,
          },
          {
            '@type': 'LocationFeatureSpecification',
            name: 'Kamar Mandi Dalam',
            value: true,
          },
          {
            '@type': 'LocationFeatureSpecification',
            name: 'Parkir Motor & Mobil',
            value: true,
          },
          {
            '@type': 'LocationFeatureSpecification',
            name: 'CCTV 24 Jam',
            value: true,
          },
          {
            '@type': 'LocationFeatureSpecification',
            name: 'Dapur Mini & Kulkas',
            value: true,
          },
        ],
        makesOffer: [
          {
            '@type': 'Offer',
            name: 'Kamar Kos Ekonomi',
            description:
              'Kamar hemat dengan kipas angin, spring bed, lemari, dapur umum, serta listrik dan air gratis.',
            price: 750000,
            priceCurrency: 'IDR',
            url: toAbsoluteSiteUrl('/kamar?type=rm_ekonomi'),
          },
          {
            '@type': 'Offer',
            name: 'Kamar Kos Deluxe',
            description:
              'Kamar AC dengan kamar mandi dalam, TV kabel, WiFi gratis, spring bed, dan lemari.',
            price: 1250000,
            priceCurrency: 'IDR',
            url: toAbsoluteSiteUrl('/kamar?type=rm_deluxe'),
          },
          {
            '@type': 'Offer',
            name: 'Kamar Kos Exclusive',
            description:
              'Studio pribadi lengkap dengan AC, Smart TV, kulkas 2 pintu, dapur mini, WiFi gratis, dan balkon belakang.',
            price: 2000000,
            priceCurrency: 'IDR',
            url: toAbsoluteSiteUrl('/kamar?type=rm_exclusive'),
          },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: homeUrl,
        name: SITE_NAME,
        inLanguage: 'id-ID',
        publisher: {
          '@id': lodgingId,
        },
      },
      {
        '@type': 'WebPage',
        '@id': `${targetUrl}#webpage`,
        url: targetUrl,
        name: targetTitle,
        description: targetDescription,
        inLanguage: 'id-ID',
        isPartOf: {
          '@id': websiteId,
        },
        about: {
          '@id': lodgingId,
        },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: targetImageUrl,
          width: SITE_OG_IMAGE_WIDTH,
          height: SITE_OG_IMAGE_HEIGHT,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${targetUrl}#breadcrumb`,
        itemListElement: breadcrumbItems,
      },
    ],
  }
}

export function resolveRouteSeo(pathname: string): ResolvedRouteSeo {
  const normalizedPath = normalizeSeoPathname(pathname)
  const matched = ROUTE_SEO_LIST.find((route) => route.path === normalizedPath)

  if (matched) {
    const canonicalUrl = toAbsoluteSiteUrl(matched.path)
    const imageUrl = toAbsoluteSiteUrl(matched.imagePath)
    const isIndexable = !matched.robots.startsWith('noindex')

    return {
      ...matched,
      canonicalPath: matched.path,
      canonicalUrl,
      imageUrl,
      isIndexable,
      jsonLd: isIndexable
        ? buildLodgingJsonLd({
            canonicalPath: matched.path,
            canonicalUrl,
            title: matched.title,
            description: matched.description,
            imageUrl,
            breadcrumbLabel: matched.breadcrumbLabel,
          })
        : null,
    }
  }

  const isAdminRoute =
    normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')

  const fallbackDefinition: RouteSeoDefinition = isAdminRoute
    ? {
        path: normalizedPath,
        title: 'Panel Admin PMS | Kos Rindang Tarakan',
        description:
          'Dashboard operasional manajemen properti dan reservasi internal Kos Rindang Tarakan.',
        keywords: 'admin kos rindang tarakan',
        imagePath: DEFAULT_IMAGE_PATH,
        imageAlt: DEFAULT_IMAGE_ALT,
        robots: NOINDEX_ROBOTS,
        ogType: 'website',
        includeInSitemap: false,
      }
    : {
        path: normalizedPath,
        title: 'Halaman Tidak Ditemukan (404) | Kos Rindang Tarakan',
        description:
          'Halaman yang Anda tuju tidak tersedia di Kos Rindang Tarakan. Kembali ke beranda untuk melihat katalog kamar tersedia.',
        keywords: 'kos rindang tarakan',
        imagePath: DEFAULT_IMAGE_PATH,
        imageAlt: DEFAULT_IMAGE_ALT,
        robots: NOINDEX_ROBOTS,
        ogType: 'website',
        includeInSitemap: false,
      }

  return {
    ...fallbackDefinition,
    canonicalPath: normalizedPath,
    canonicalUrl: toAbsoluteSiteUrl(normalizedPath),
    imageUrl: toAbsoluteSiteUrl(fallbackDefinition.imagePath),
    isIndexable: false,
    jsonLd: null,
  }
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function serializeJsonLdForHtml(jsonLd: Record<string, unknown>): string {
  return JSON.stringify(jsonLd).replace(/</g, '\\u003c')
}

export function buildRouteSeoHtmlHead(seo: ResolvedRouteSeo): string {
  const lines: string[] = [
    `<title>${escapeHtmlText(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`,
    `<meta name="author" content="${escapeHtmlAttr(SITE_NAME)}" />`,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`,
    `<meta name="geo.region" content="ID-KU" />`,
    `<meta name="geo.placename" content="Tarakan" />`,
    `<meta name="geo.position" content="${SITE_GEO.latitude};${SITE_GEO.longitude}" />`,
    `<meta name="ICBM" content="${SITE_GEO.latitude}, ${SITE_GEO.longitude}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`,
    `<meta property="og:locale" content="${escapeHtmlAttr(SITE_OG_LOCALE)}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(seo.imageUrl)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtmlAttr(seo.imageUrl)}" />`,
    `<meta property="og:image:type" content="${escapeHtmlAttr(SITE_OG_IMAGE_TYPE)}" />`,
    `<meta property="og:image:width" content="${SITE_OG_IMAGE_WIDTH}" />`,
    `<meta property="og:image:height" content="${SITE_OG_IMAGE_HEIGHT}" />`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(seo.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(seo.imageUrl)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(seo.imageAlt)}" />`,
  ]

  if (seo.jsonLd) {
    lines.push(
      `<script type="application/ld+json">${serializeJsonLdForHtml(seo.jsonLd)}</script>`,
    )
  }

  return lines.map((line) => `    ${line}`).join('\n')
}

const MANAGED_TAG_PATTERNS: readonly RegExp[] = [
  /<title>[\s\S]*?<\/title>\s*/gi,
  /<meta\b[^>]*\bname=["'](?:description|keywords|author|robots|geo\.region|geo\.placename|geo\.position|ICBM|twitter:[^"']+)["'][^>]*>\s*/gi,
  /<meta\b[^>]*\bproperty=["']og:[^"']+["'][^>]*>\s*/gi,
  /<link\b[^>]*\brel=["']canonical["'][^>]*>\s*/gi,
  /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi,
]

export function applySeoToHtmlString(
  html: string,
  seo: ResolvedRouteSeo,
): string {
  const renderedBlock = `${SEO_HEAD_START_MARKER}\n${buildRouteSeoHtmlHead(seo)}\n    ${SEO_HEAD_END_MARKER}`

  const markerRegex = new RegExp(
    `${SEO_HEAD_START_MARKER}[\\s\\S]*?${SEO_HEAD_END_MARKER}`,
    'm',
  )

  if (markerRegex.test(html)) {
    return html.replace(markerRegex, renderedBlock)
  }

  let cleaned = html
  for (const pattern of MANAGED_TAG_PATTERNS) {
    cleaned = cleaned.replace(pattern, '')
  }

  if (/<\/head>/i.test(cleaned)) {
    return cleaned.replace(/<\/head>/i, `    ${renderedBlock}\n  </head>`)
  }

  return `${renderedBlock}\n${cleaned}`
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function buildSitemapXml(lastmod = '2026-12-13'): string {
  const urls = SITEMAP_ROUTES.map((route) => {
    const loc = escapeXml(toAbsoluteSiteUrl(route.path))
    const imageLoc = escapeXml(toAbsoluteSiteUrl(route.imagePath))
    const imageTitle = escapeXml(route.title)
    const imageCaption = escapeXml(route.imageAlt)
    const changefreq = route.sitemapChangefreq ?? 'weekly'
    const priority = route.sitemapPriority ?? '0.8'

    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      '    <image:image>',
      `      <image:loc>${imageLoc}</image:loc>`,
      `      <image:title>${imageTitle}</image:title>`,
      `      <image:caption>${imageCaption}</image:caption>`,
      '    </image:image>',
      '  </url>',
    ].join('\n')
  }).join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    urls,
    '</urlset>',
    '',
  ].join('\n')
}

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /login',
    '',
    `Sitemap: ${toAbsoluteSiteUrl('/sitemap.xml')}`,
    '',
  ].join('\n')
}
