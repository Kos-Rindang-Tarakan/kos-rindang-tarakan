import { describe, expect, test } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { TestimonialsSection } from '../src/components/home/TestimonialsSection.tsx'
import googleReviewsData from '../src/data/googleReviews.json'
import type { GoogleReviewItem } from '../src/types/testimonial.ts'

const REVIEWS = googleReviewsData as GoogleReviewItem[]
const LEGACY_DUMMY_NAMES = [
  'Andi Rahman',
  'Dina Novitasari',
  'Rizky Hidayat',
  'Siti Mulyani',
  'Budi Prasetyo',
]

describe('ulasan asli Google Maps di halaman utama', () => {
  test('googleReviews.json menyimpan ulasan asli beserta foto profil lokal & tautan share Google Maps', () => {
    expect(REVIEWS.length).toBeGreaterThanOrEqual(4)

    for (const item of REVIEWS) {
      expect(item.authorName.trim().length).toBeGreaterThan(0)
      expect(item.rating).toBeGreaterThanOrEqual(1)
      expect(item.rating).toBeLessThanOrEqual(5)
      expect(item.publishedAtLabel.trim().length).toBeGreaterThan(0)
      expect(item.quote.trim().length).toBeGreaterThan(0)
      expect(item.reviewUrl).toMatch(/^https:\/\/maps\.app\.goo\.gl\//)
      expect(item.avatarUrl).toMatch(/^\/images\/reviews\//)

      const avatarFilePath = path.join(
        import.meta.dir,
        '..',
        'public',
        item.avatarUrl.replace(/^\//, ''),
      )
      expect(fs.existsSync(avatarFilePath)).toBe(true)

      for (const dummyName of LEGACY_DUMMY_NAMES) {
        expect(item.authorName).not.toBe(dummyName)
      }
    }
  })

  test('TestimonialsSection merender ulasan pertama, foto profil, tautan Google Review, dan keterangan sumber', () => {
    const html = renderToStaticMarkup(<TestimonialsSection />)

    expect(html).toContain('Elma Seplidarwati')
    expect(html).toContain('/images/reviews/review-elma.png')
    expect(html).toContain('https://maps.app.goo.gl/tuHPaW6QK54J8dQv5')
    expect(html).toContain('https://maps.app.goo.gl/HHKk9fqY3f4UV3zp6')
    expect(html).toContain('Dilansir dari Google Maps Review')
    expect(html).not.toContain('Penghuni Terverifikasi')
    expect(html).not.toContain('→')

    for (const dummyName of LEGACY_DUMMY_NAMES) {
      expect(html).not.toContain(dummyName)
    }
  })
})
