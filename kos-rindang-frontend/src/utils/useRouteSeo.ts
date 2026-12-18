import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { SITE_NAME, resolveRouteSeo } from '../config/seoMetadata.ts'

function upsertMetaTag(
  doc: Document,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string,
): void {
  const selector = `meta[${attrName}="${attrValue}"]`
  let element = doc.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = doc.createElement('meta')
    element.setAttribute(attrName, attrValue)
    doc.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function upsertCanonicalLink(doc: Document, href: string): void {
  let element = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = doc.createElement('link')
    element.setAttribute('rel', 'canonical')
    doc.head.appendChild(element)
  }
  element.setAttribute('href', href)
}

function syncJsonLdScript(
  doc: Document,
  jsonLd: Record<string, unknown> | null,
): void {
  const existing = doc.head.querySelector<HTMLScriptElement>(
    'script[type="application/ld+json"]',
  )

  if (!jsonLd) {
    existing?.remove()
    return
  }

  const script = existing ?? doc.createElement('script')
  script.setAttribute('type', 'application/ld+json')
  script.textContent = JSON.stringify(jsonLd)
  if (!existing) {
    doc.head.appendChild(script)
  }
}

export function applyRouteSeoToDocument(
  pathname: string,
  doc: Document = document,
): void {
  const seo = resolveRouteSeo(pathname)
  doc.title = seo.title

  upsertMetaTag(doc, 'name', 'description', seo.description)
  upsertMetaTag(doc, 'name', 'keywords', seo.keywords)
  upsertMetaTag(doc, 'name', 'author', SITE_NAME)
  upsertMetaTag(doc, 'name', 'robots', seo.robots)
  upsertCanonicalLink(doc, seo.canonicalUrl)

  upsertMetaTag(doc, 'property', 'og:type', seo.ogType)
  upsertMetaTag(doc, 'property', 'og:title', seo.title)
  upsertMetaTag(doc, 'property', 'og:description', seo.description)
  upsertMetaTag(doc, 'property', 'og:url', seo.canonicalUrl)
  upsertMetaTag(doc, 'property', 'og:image', seo.imageUrl)
  upsertMetaTag(doc, 'property', 'og:image:secure_url', seo.imageUrl)
  upsertMetaTag(doc, 'property', 'og:image:alt', seo.imageAlt)

  upsertMetaTag(doc, 'name', 'twitter:card', 'summary_large_image')
  upsertMetaTag(doc, 'name', 'twitter:title', seo.title)
  upsertMetaTag(doc, 'name', 'twitter:description', seo.description)
  upsertMetaTag(doc, 'name', 'twitter:image', seo.imageUrl)
  upsertMetaTag(doc, 'name', 'twitter:image:alt', seo.imageAlt)

  syncJsonLdScript(doc, seo.jsonLd)
}

export function useRouteSeo(): void {
  const { pathname } = useLocation()

  useEffect(() => {
    applyRouteSeoToDocument(pathname)
  }, [pathname])
}
