import { describe, expect, test } from 'bun:test'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ROUTE_SEO_LIST,
  SITE_CANONICAL_ORIGIN,
  SITE_GEO,
  SITE_OG_IMAGE_HEIGHT,
  SITE_OG_IMAGE_WIDTH,
  STATIC_HTML_ROUTES,
  applySeoToHtmlString,
  buildLodgingJsonLd,
  buildRobotsTxt,
  buildSitemapXml,
  normalizeSeoPathname,
  resolveRouteSeo,
} from '../src/config/seoMetadata.ts'
import { applyRouteSeoToDocument } from '../src/utils/useRouteSeo.ts'

const PROJECT_ROOT = resolve(import.meta.dir, '..')

interface FakeHeadElement {
  tagName: string
  attrs: Record<string, string>
  textContent: string | null
  setAttribute: (name: string, value: string) => void
  getAttribute: (name: string) => string | undefined
  remove: () => void
}

function createMockDocument() {
  const children: FakeHeadElement[] = []

  const makeEl = (tagName: string): FakeHeadElement => {
    const el: FakeHeadElement = {
      tagName: tagName.toLowerCase(),
      attrs: {},
      textContent: null,
      setAttribute(name: string, value: string) {
        el.attrs[name] = value
      },
      getAttribute(name: string) {
        return el.attrs[name]
      },
      remove() {
        const idx = children.indexOf(el)
        if (idx >= 0) children.splice(idx, 1)
      },
    }
    return el
  }

  const head = {
    children,
    querySelector(selector: string) {
      const metaMatch = selector.match(/^meta\[(name|property)="([^"]+)"\]$/)
      if (metaMatch) {
        const [, attr, value] = metaMatch
        return (
          children.find(
            (el) => el.tagName === 'meta' && el.attrs[attr] === value,
          ) ?? null
        )
      }
      if (selector === 'link[rel="canonical"]') {
        return (
          children.find(
            (el) => el.tagName === 'link' && el.attrs['rel'] === 'canonical',
          ) ?? null
        )
      }
      if (selector === 'script[type="application/ld+json"]') {
        return (
          children.find(
            (el) =>
              el.tagName === 'script' &&
              el.attrs['type'] === 'application/ld+json',
          ) ?? null
        )
      }
      return null
    },
    appendChild(el: FakeHeadElement) {
      children.push(el)
      return el
    },
  }

  const doc = {
    title: '',
    head,
    createElement(tagName: string) {
      return makeEl(tagName)
    },
  }

  return { doc: doc as unknown as Document, head }
}

describe('seoMetadata & WhatsApp/OG configuration', () => {
  test('normalizeSeoPathname menormalisasi trailing slash, query, dan hash', () => {
    expect(normalizeSeoPathname('/')).toBe('/')
    expect(normalizeSeoPathname('')).toBe('/')
    expect(normalizeSeoPathname('/kamar/')).toBe('/kamar')
    expect(normalizeSeoPathname('/kamar?type=rm_deluxe#list')).toBe('/kamar')
    expect(normalizeSeoPathname('kalkulator/')).toBe('/kalkulator')
  })

  test('resolveRouteSeo memetakan seluruh rute publik, login, admin, dan 404 dengan tepat', () => {
    const home = resolveRouteSeo('/')
    expect(home.isIndexable).toBe(true)
    expect(home.robots).toContain('index, follow')
    expect(home.canonicalUrl).toBe(`${SITE_CANONICAL_ORIGIN}/`)
    expect(home.imageUrl).toBe(
      `${SITE_CANONICAL_ORIGIN}/images/fasad-utama-kompleks-kos-rindang.jpg`,
    )
    expect(home.jsonLd).not.toBeNull()

    const rooms = resolveRouteSeo('/kamar/?type=rm_deluxe')
    expect(rooms.isIndexable).toBe(true)
    expect(rooms.canonicalUrl).toBe(`${SITE_CANONICAL_ORIGIN}/kamar`)
    expect(rooms.imageUrl).toBe(
      `${SITE_CANONICAL_ORIGIN}/images/eksterior-gedung-balkon-parkir-motor.jpg`,
    )

    const rec = resolveRouteSeo('/rekomendasi')
    expect(rec.isIndexable).toBe(true)
    expect(rec.canonicalUrl).toBe(`${SITE_CANONICAL_ORIGIN}/rekomendasi`)
    expect(rec.imageUrl).toBe(
      `${SITE_CANONICAL_ORIGIN}/images/kamar-exclusive-interior.jpg`,
    )

    const calc = resolveRouteSeo('/kalkulator')
    expect(calc.isIndexable).toBe(true)
    expect(calc.canonicalUrl).toBe(`${SITE_CANONICAL_ORIGIN}/kalkulator`)
    expect(calc.imageUrl).toBe(
      `${SITE_CANONICAL_ORIGIN}/images/eksterior-fasad-unit-teras-dua-lantai.jpg`,
    )

    const track = resolveRouteSeo('/lacak-booking')
    expect(track.isIndexable).toBe(true)
    expect(track.canonicalUrl).toBe(`${SITE_CANONICAL_ORIGIN}/lacak-booking`)

    const login = resolveRouteSeo('/login')
    expect(login.isIndexable).toBe(false)
    expect(login.robots).toBe('noindex, nofollow')
    expect(login.jsonLd).toBeNull()

    const admin = resolveRouteSeo('/admin/rooms')
    expect(admin.isIndexable).toBe(false)
    expect(admin.robots).toBe('noindex, nofollow')
    expect(admin.jsonLd).toBeNull()

    const notFound = resolveRouteSeo('/rute-tidak-ada')
    expect(notFound.isIndexable).toBe(false)
    expect(notFound.robots).toBe('noindex, nofollow')
    expect(notFound.jsonLd).toBeNull()
  })

  test('seluruh aset og:image menggunakan URL HTTPS absolut, tersedia di public/, dan berukuran < 300 KB untuk WhatsApp', () => {
    expect(SITE_OG_IMAGE_WIDTH).toBe(1280)
    expect(SITE_OG_IMAGE_HEIGHT).toBe(720)

    for (const route of ROUTE_SEO_LIST) {
      const resolved = resolveRouteSeo(route.path)
      expect(resolved.canonicalUrl.startsWith('https://www.kosrindangtarakan.web.id')).toBe(
        true,
      )
      expect(resolved.imageUrl.startsWith('https://www.kosrindangtarakan.web.id/images/')).toBe(
        true,
      )

      const relativeAssetPath = route.imagePath.replace(/^\/+/, '')
      const absoluteFilePath = resolve(PROJECT_ROOT, 'public', relativeAssetPath)
      const stat = statSync(absoluteFilePath)
      expect(stat.isFile()).toBe(true)
      expect(stat.size).toBeGreaterThan(0)
      expect(stat.size).toBeLessThan(300 * 1024)
    }
  })

  test('buildLodgingJsonLd menghasilkan schema LodgingBusiness, WebSite, WebPage, dan BreadcrumbList yang valid', () => {
    const homeGraph = buildLodgingJsonLd()['@graph'] as Array<Record<string, unknown>>
    const lodging = homeGraph.find((node) => node['@type'] === 'LodgingBusiness')
    const website = homeGraph.find((node) => node['@type'] === 'WebSite')
    const webpage = homeGraph.find((node) => node['@type'] === 'WebPage')
    const breadcrumb = homeGraph.find((node) => node['@type'] === 'BreadcrumbList')

    expect(lodging).toBeDefined()
    expect(website).toBeDefined()
    expect(webpage).toBeDefined()
    expect(breadcrumb).toBeDefined()
    expect(lodging?.['name']).toBe('Kos Rindang Tarakan')
    expect(lodging?.['telephone']).toBe('+62-822-5669-9705')
    expect(lodging?.['geo']).toEqual({
      '@type': 'GeoCoordinates',
      latitude: SITE_GEO.latitude,
      longitude: SITE_GEO.longitude,
    })

    const offers = lodging?.['makesOffer'] as Array<Record<string, unknown>>
    expect(offers.map((offer) => offer['price'])).toEqual([750000, 1250000, 2000000])

    const roomsSeo = resolveRouteSeo('/kamar')
    const roomsGraph = buildLodgingJsonLd(roomsSeo)['@graph'] as Array<
      Record<string, unknown>
    >
    const roomsBreadcrumb = roomsGraph.find(
      (node) => node['@type'] === 'BreadcrumbList',
    )
    const items = roomsBreadcrumb?.['itemListElement'] as Array<Record<string, unknown>>
    expect(items).toHaveLength(2)
    expect(items[1]?.['name']).toBe('Katalog Kamar')
    expect(items[1]?.['item']).toBe(`${SITE_CANONICAL_ORIGIN}/kamar`)
  })

  test('applySeoToHtmlString memperbarui head tanpa duplikasi tag baik dengan marker maupun tanpa marker', () => {
    const fixtureWithoutMarkers = [
      '<!doctype html>',
      '<html lang="id">',
      '  <head>',
      '    <meta charset="UTF-8" />',
      '    <title>Old Title</title>',
      '    <meta name="description" content="Old desc" />',
      '    <link rel="canonical" href="https://example.com/" />',
      '    <meta property="og:title" content="Old OG" />',
      '    <script type="application/ld+json">{"old":true}</script>',
      '  </head>',
      '  <body><div id="root"></div></body>',
      '</html>',
    ].join('\n')

    const roomsSeo = resolveRouteSeo('/kamar')
    const firstPass = applySeoToHtmlString(fixtureWithoutMarkers, roomsSeo)
    const secondPass = applySeoToHtmlString(firstPass, resolveRouteSeo('/kalkulator'))

    expect(firstPass).toContain(
      `<link rel="canonical" href="${SITE_CANONICAL_ORIGIN}/kamar" />`,
    )
    expect(firstPass).toContain(
      `<meta property="og:image" content="${SITE_CANONICAL_ORIGIN}/images/eksterior-gedung-balkon-parkir-motor.jpg" />`,
    )
    expect(firstPass).not.toContain('Old Title')
    expect(firstPass).not.toContain('{"old":true}')

    expect(secondPass.match(/<title>/g)).toHaveLength(1)
    expect(secondPass.match(/rel="canonical"/g)).toHaveLength(1)
    expect(secondPass.match(/property="og:image"/g)).toHaveLength(1)
    expect(secondPass.match(/application\/ld\+json/g)).toHaveLength(1)
    expect(secondPass).toContain(
      `<link rel="canonical" href="${SITE_CANONICAL_ORIGIN}/kalkulator" />`,
    )

    const loginHtml = applySeoToHtmlString(firstPass, resolveRouteSeo('/login'))
    expect(loginHtml).toContain('<meta name="robots" content="noindex, nofollow" />')
    expect(loginHtml).not.toContain('application/ld+json')
  })

  test('STATIC_HTML_ROUTES, index.html, robots.txt, sitemap.xml, dan vercel.json tetap sinkron', () => {
    expect(STATIC_HTML_ROUTES.map((route) => route.outputFile)).toEqual([
      'kamar.html',
      'rekomendasi.html',
      'kalkulator.html',
      'lacak-booking.html',
      'login.html',
    ])

    const robotsTxt = readFileSync(
      resolve(PROJECT_ROOT, 'public/robots.txt'),
      'utf8',
    )
    expect(robotsTxt).toBe(buildRobotsTxt())

    const sitemapXml = readFileSync(
      resolve(PROJECT_ROOT, 'public/sitemap.xml'),
      'utf8',
    )
    expect(sitemapXml).toBe(buildSitemapXml())

    const rawIndexHtml = readFileSync(
      resolve(PROJECT_ROOT, 'index.html'),
      'utf8',
    )
    const expectedIndexHtml = applySeoToHtmlString(rawIndexHtml, resolveRouteSeo('/'))
    expect(rawIndexHtml).toBe(expectedIndexHtml)

    const vercelConfig = JSON.parse(
      readFileSync(resolve(PROJECT_ROOT, 'vercel.json'), 'utf8'),
    ) as {
      cleanUrls?: boolean
      trailingSlash?: boolean
      rewrites?: Array<{ source: string; destination: string }>
      headers?: Array<{
        source: string
        headers: Array<{ key: string; value: string }>
      }>
    }

    expect(vercelConfig.cleanUrls).toBe(true)
    expect(vercelConfig.trailingSlash).toBe(false)
    expect(vercelConfig.rewrites).toEqual([
      { source: '/(.*)', destination: '/index' },
    ])
    expect(
      vercelConfig.headers?.some(
        (rule) =>
          rule.source === '/login' &&
          rule.headers.some(
            (header) =>
              header.key === 'X-Robots-Tag' &&
              header.value === 'noindex, nofollow',
          ),
      ),
    ).toBe(true)
  })

  test('applyRouteSeoToDocument menyinkronkan title, meta, canonical, dan JSON-LD saat navigasi SPA', () => {
    const { doc, head } = createMockDocument()

    applyRouteSeoToDocument('/', doc)
    expect(doc.title).toBe(
      'Kos Rindang Tarakan — Hunian Kos Nyaman, Asri & Siap Huni',
    )
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${SITE_CANONICAL_ORIGIN}/`,
    )
    expect(head.querySelector('script[type="application/ld+json"]')).not.toBeNull()

    applyRouteSeoToDocument('/kamar', doc)
    expect(doc.title).toContain('Katalog Tipe Kamar')
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${SITE_CANONICAL_ORIGIN}/kamar`,
    )
    expect(
      head.querySelector('meta[property="og:image"]')?.getAttribute('content'),
    ).toBe(
      `${SITE_CANONICAL_ORIGIN}/images/eksterior-gedung-balkon-parkir-motor.jpg`,
    )
    expect(
      head.children.filter((el) => el.tagName === 'link' && el.attrs['rel'] === 'canonical'),
    ).toHaveLength(1)

    applyRouteSeoToDocument('/login', doc)
    expect(
      head.querySelector('meta[name="robots"]')?.getAttribute('content'),
    ).toBe('noindex, nofollow')
    expect(head.querySelector('script[type="application/ld+json"]')).toBeNull()

    applyRouteSeoToDocument('/rekomendasi', doc)
    expect(doc.title).toContain('Rekomendasi Tipe Kamar')
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${SITE_CANONICAL_ORIGIN}/rekomendasi`,
    )
    expect(head.querySelector('script[type="application/ld+json"]')).not.toBeNull()

    applyRouteSeoToDocument('/kalkulator', doc)
    expect(head.querySelector('script[type="application/ld+json"]')).not.toBeNull()
  })
})
