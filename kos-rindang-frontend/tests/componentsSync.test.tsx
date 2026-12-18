import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { AdminSidebar } from '../src/components/admin/AdminSidebar.tsx'
import { BookingTable } from '../src/components/admin/BookingTable.tsx'
import { ForecastChartCard } from '../src/components/admin/ForecastChartCard.tsx'
import { RoomFormModal } from '../src/components/admin/RoomFormModal.tsx'
import { ChatPanel } from '../src/components/chat/ChatWidget.tsx'
import { CalculatorTeaserSection } from '../src/components/home/CalculatorTeaserSection.tsx'
import { HeroSection } from '../src/components/home/HeroSection.tsx'
import { RecommendationTeaserSection } from '../src/components/home/RecommendationTeaserSection.tsx'
import { Navbar } from '../src/components/layout/Navbar.tsx'
import { RecommendationList } from '../src/components/recommendation/RecommendationList.tsx'
import { BookingStatusCard } from '../src/components/tracking/BookingStatusCard.tsx'
import { WhatsappPairingPanel } from '../src/components/admin/WhatsappPairingPanel.tsx'
import { CalculatorPage } from '../src/pages/CalculatorPage.tsx'
import { RecommendationPage } from '../src/pages/RecommendationPage.tsx'
import { RoomsPage } from '../src/pages/RoomsPage.tsx'
import type { OccupancyForecastData } from '../src/types/admin.ts'
import { renderChatMarkdown } from '../src/utils/chatMarkdown.tsx'

describe('sinkronisasi render komponen UI terhadap API spec & backend terbaru', () => {
  test('RecommendationList menampilkan peringkat, warnings, dan aksi lengkap tanpa kotak note', () => {
    const html = renderToStaticMarkup(
      <RecommendationList
        recommendation={{
          recommendations: [
            {
              rank: 1,
              room_id: 'rm_exclusive',
              room_name: 'Exclusive',
              monthly_price: 2_000_000,
              available_stock: 2,
              match_score: 0.7042,
              matched_facilities: ['WiFi gratis'],
              suggested_addons: [],
            },
          ],
          warnings: ['Usia 19 di luar rentang data latih (21-40).'],
        }}
        isLoading={false}
        onSelectRoom={() => {}}
        onViewDetail={() => {}}
        onBookRoom={() => {}}
      />,
    )

    expect(html).toContain('Exclusive')
    expect(html).toContain('Usia 19 di luar rentang data latih (21-40).')
    expect(html).toContain('Detail Kamar')
    expect(html).toContain('Hitung di Kalkulator')
    expect(html).toContain('Booking Mandiri')
    expect(html).not.toContain('Prototipe berbasis data sintetik')
  })

  test('ForecastChartCard memakai opsi 1..6, menampilkan total_rooms & warnings, serta bebas SARIMA/undefined', () => {
    const singlePointForecast: OccupancyForecastData = {
      total_rooms: 46,
      historical: [
        { month: '2026-10', occupancy_rate: 87.0 },
        { month: '2026-11', occupancy_rate: 87.0 },
      ],
      forecast: [
        {
          month: '2026-12',
          predicted_occupancy_rate: 74.6,
          lower_bound: 73.6,
          upper_bound: 75.7,
        },
      ],
      warnings: ['Model hanya meramal sampai 2027-05.'],
    }

    const htmlSingle = renderToStaticMarkup(
      <ForecastChartCard
        data={singlePointForecast}
        monthsAhead={1}
        isLoading={false}
        errorMessage={null}
        onMonthsChange={() => {}}
        onRetry={() => {}}
      />,
    )

    expect(htmlSingle).toContain('46')
    expect(htmlSingle).toContain('Model hanya meramal sampai 2027-05.')
    expect(htmlSingle).toContain('6 Bulan ke Depan')
    expect(htmlSingle).not.toContain('12 Bulan ke Depan')
    expect(htmlSingle).not.toContain('SARIMA')
    expect(htmlSingle).not.toContain('(undefined)')

    const multiPointForecast: OccupancyForecastData = {
      total_rooms: 46,
      historical: singlePointForecast.historical,
      forecast: [
        ...singlePointForecast.forecast,
        {
          month: '2027-01',
          predicted_occupancy_rate: 70.3,
          lower_bound: 69.2,
          upper_bound: 71.4,
        },
      ],
      warnings: [],
    }
    const htmlMulti = renderToStaticMarkup(
      <ForecastChartCard
        data={multiPointForecast}
        monthsAhead={2}
        isLoading={false}
        errorMessage={null}
        onMonthsChange={() => {}}
        onRetry={() => {}}
      />,
    )
    expect(htmlMulti).toContain('<polygon')
    expect(htmlMulti).toContain('h-7 flex items-center md:justify-end shrink-0')
  })

  test('RoomFormModal menghapus input total_units dan tetap menyertakan arahan Kelola Unit', () => {
    const html = renderToStaticMarkup(
      <RoomFormModal
        isOpen
        sessionKey={1}
        editingRoom={null}
        isSaving={false}
        onSubmit={async () => {}}
        onClose={() => {}}
      />,
    )

    expect(html).not.toContain('roomFormUnits')
    expect(html).not.toContain('Total Unit Kamar')
    expect(html).toContain('Kelola Unit')
  })

  test('BookingStatusCard dan BookingTable menampilkan unit_code bila tersedia', () => {
    const trackingHtml = renderToStaticMarkup(
      <BookingStatusCard
        booking={{
          booking_code: 'KRT-20261215-D01000',
          status: 'APPROVED',
          room_name: 'Deluxe',
          unit_code: 'D01',
          customer_name: 'Budi',
          check_in_date: '2026-12-20',
          duration_months: 3,
          total_estimated_cost: 3_750_000,
          can_submit_review: false,
        }}
      />,
    )
    expect(trackingHtml).toContain('Deluxe · Unit D01')

    const tableHtml = renderToStaticMarkup(
      <BookingTable
        items={[
          {
            id: 'bkg-1',
            booking_code: 'KRT-20261215-D01000',
            status: 'PENDING_SOFT_HOLD',
            customer_name: 'Budi',
            customer_phone: '6281234567890',
            occupation: 'Karyawan',
            room_id: 'rm-1',
            room_name: 'Deluxe',
            unit_code: 'D01',
            check_in_date: '2026-12-20',
            duration_months: 3,
            total_estimated_cost: 3_750_000,
            created_at: '2026-12-15T00:00:00Z',
          },
        ]}
        pagination={{ page: 1, limit: 20, total_items: 1, total_pages: 1 }}
        statusFilter=""
        isLoading={false}
        processingId={null}
        onStatusFilterChange={() => {}}
        onPageChange={() => {}}
        onSelectAction={() => {}}
      />,
    )
    expect(tableHtml).toContain('D01')
  })

  test('WhatsappPairingPanel merender QR & status teks berwarna tanpa pembungkus tombol, panah teks, maupun jargon teknis', () => {
    const qrHtml = renderToStaticMarkup(
      <WhatsappPairingPanel
        session={{ name: 'admin-kos-rindang-session', status: 'SCAN_QR_CODE' }}
        qrData={{
          status: 'SCAN_QR_CODE',
          qr: 'data:image/png;base64,MOCKQR',
        }}
        isLoadingSession={false}
        isPreparingSession={false}
        isLoadingQr={false}
        errorMessage={null}
        onRefreshAll={() => {}}
        onPrepareAndShowQr={() => {}}
        onRefreshQr={() => {}}
      />,
    )
    expect(qrHtml).toContain('Bot WhatsApp Kos Rindang')
    expect(qrHtml).toContain('Menunggu Pemindaian QR')
    expect(qrHtml).toContain('text-amber-700')
    expect(qrHtml).toContain('data:image/png;base64,MOCKQR')
    expect(qrHtml).not.toContain('SCAN_QR_CODE')
    expect(qrHtml).not.toContain('admin-kos-rindang-session')
    expect(qrHtml).not.toContain('→')
    expect(qrHtml).not.toContain('WAHA')
    expect(qrHtml).not.toContain('Webhook')
    expect(qrHtml).not.toContain('ADMIN_WHATSAPP_NUMBER')
    expect(qrHtml).not.toContain('RAG')
    expect(qrHtml).not.toContain('rounded-full border')

    const workingHtml = renderToStaticMarkup(
      <WhatsappPairingPanel
        session={{ name: 'admin-kos-rindang-session', status: 'WORKING' }}
        qrData={{ status: 'WORKING', qr: null }}
        isLoadingSession={false}
        isPreparingSession={false}
        isLoadingQr={false}
        errorMessage={null}
        onRefreshAll={() => {}}
        onPrepareAndShowQr={() => {}}
        onRefreshQr={() => {}}
      />,
    )
    expect(workingHtml).toContain('Terhubung')
    expect(workingHtml).toContain('text-emerald-700')
    expect(workingHtml).toContain('Perangkat WhatsApp Sudah Tertaut')
    expect(workingHtml).not.toContain('WORKING')
    expect(workingHtml).not.toContain('rounded-full border')
    expect(workingHtml).not.toContain('data:image/png;base64,MOCKQR')
  })

  test('renderChatMarkdown merender tabel GFM, bold, list, tautan aman, dan mengabaikan protokol berbahaya', () => {
    const sample = [
      '### Ketersediaan Kamar',
      '',
      'Berikut daftar **Kos Rindang Tarakan** (`room_id` tetap utuh):',
      '',
      '| Tipe | Harga/bulan | Stok Tersedia |',
      '|------|-------------|---------------|',
      '| **Ekonomi** | Rp750.000 | 2 kamar kosong |',
      '| **Deluxe** | Rp1.250.000 | 2 kamar kosong |',
      '',
      '- Dekat pusat kota',
      '- Aman 24 jam',
      '',
      'Cek [Katalog](https://www.kosrindangtarakan.web.id/kamar) atau [Bahaya](javascript:alert(1)).',
    ].join('\n')

    const html = renderToStaticMarkup(<div>{renderChatMarkdown(sample)}</div>)

    expect(html).toContain('<h4')
    expect(html).toContain('<table')
    expect(html).toContain('<thead')
    expect(html).toContain('<tbody')
    expect(html).toContain('<th')
    expect(html).toContain('<td')
    expect(html).toContain('<strong')
    expect(html).toContain('Ekonomi')
    expect(html).toContain('<ul')
    expect(html).toContain('<li')
    expect(html).toContain('<code')
    expect(html).toContain('>room_id</code>')
    expect(html).not.toContain('<em>id</em>')
    expect(html).toContain('href="https://www.kosrindangtarakan.web.id/kamar"')
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('Bahaya)')
  })

  test('ChatPanel memakai grid 2 kolom untuk quick questions saat awal dan menyembunyikannya setelah ada chat user', () => {
    const initialHtml = renderToStaticMarkup(
      <ChatPanel
        messages={[
          {
            id: 'welcome',
            sender: 'bot',
            text: 'Halo! Selamat datang.',
          },
        ]}
        isSending={false}
        inputValue=""
        onInputChange={() => {}}
        onSubmit={() => {}}
        onSelectQuickPrompt={() => {}}
        onClose={() => {}}
      />,
    )
    expect(initialHtml).toContain('grid-cols-2')
    expect(initialHtml).not.toContain('overflow-x-auto grid-cols-2')
    expect(initialHtml).toContain('Kamar kosong?')
    expect(initialHtml).toContain('Deluxe vs Exclusive')
    expect(initialHtml).toContain('Cara booking')
    expect(initialHtml).toContain('Lapor keluhan')

    const afterChatHtml = renderToStaticMarkup(
      <ChatPanel
        messages={[
          {
            id: 'welcome',
            sender: 'bot',
            text: 'Halo! Selamat datang.',
          },
          {
            id: 'u1',
            sender: 'user',
            text: 'Kamar apa saja yang masih kosong?',
          },
          {
            id: 'b1',
            sender: 'bot',
            text: '| Tipe | Harga |\n|---|---|\n| **Ekonomi** | Rp750.000 |',
          },
        ]}
        isSending={false}
        inputValue=""
        onInputChange={() => {}}
        onSubmit={() => {}}
        onSelectQuickPrompt={() => {}}
        onClose={() => {}}
      />,
    )
    expect(afterChatHtml).toContain('<table')
    expect(afterChatHtml).toContain('Ekonomi')
    expect(afterChatHtml).not.toContain('grid-cols-2')
    expect(afterChatHtml).not.toContain('Deluxe vs Exclusive')
  })

  test('AdminSidebar menyembunyikan overflow-x dan mengganti label Ciutkan Menu menjadi Kecilkan Menu', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminSidebar
          isCollapsed={false}
          isMobileOpen={false}
          onToggleCollapse={() => {}}
          onCloseMobile={() => {}}
        />
      </MemoryRouter>,
    )

    expect(html).toContain('overflow-x-hidden')
    expect(html).toContain('Kecilkan Menu')
    expect(html).not.toContain('Ciutkan')
  })

  test('HeroSection merender headline 3 baris utuh dengan kelas animasi masked reveal tanpa duplikasi teks atau perubahan informasi', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <HeroSection />
      </MemoryRouter>,
    )

    expect(html).toContain('Temukan Kamar')
    expect(html).toContain('Kos Impian Anda')
    expect(html).toContain('Hari Ini')
    expect(html.match(/Temukan Kamar/g)?.length).toBe(1)
    expect(html.match(/Kos Impian Anda/g)?.length).toBe(1)
    expect(html.match(/Hari Ini/g)?.length).toBe(1)
    expect(html).toContain('hero-mask-line')
    expect(html).toContain('hero-mask-rise')
    expect(html).toContain('hero-gold-shimmer')
    expect(html).toContain('hero-pill-rise')
    expect(html).toContain('hero-photo-settle')
    expect(html).toContain('Tarakan, Kaltara')
    expect(html).toContain('46 Unit Kamar')
  })

  test('Beranda & Navigasi memisahkan Rekomendasi (/rekomendasi) dan Kalkulator (/kalkulator) secara jelas', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <Navbar />
      </MemoryRouter>,
    )
    expect(navHtml).toContain('href="/rekomendasi"')
    expect(navHtml).toContain('Rekomendasi')
    expect(navHtml).toContain('href="/kalkulator"')
    expect(navHtml).toContain('Kalkulator')

    const recTeaserHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <RecommendationTeaserSection />
      </MemoryRouter>,
    )
    expect(recTeaserHtml).toContain('href="/rekomendasi"')
    expect(recTeaserHtml).toContain('REKOMENDASI KAMAR AI')
    expect(recTeaserHtml).toContain('Match')

    const calcTeaserHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <CalculatorTeaserSection />
      </MemoryRouter>,
    )
    expect(calcTeaserHtml).toContain('href="/kalkulator"')
    expect(calcTeaserHtml).toContain('KALKULATOR BIAYA SEWA')
    expect(calcTeaserHtml).not.toContain('Match Score')
    expect(calcTeaserHtml).not.toContain('% Match')
  })

  test('Halaman publik merender headline seragam tanpa efek ketik dan memisahkan form Rekomendasi dari Kalkulator', () => {
    const roomsHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/kamar']}>
        <RoomsPage />
      </MemoryRouter>,
    )
    expect(roomsHtml).toContain('Pilihan Kamar &amp; Perbandingan Fasilitas')
    expect(roomsHtml.match(/Pilihan Kamar &amp; Perbandingan Fasilitas/g)?.length).toBe(1)

    const calcHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/kalkulator']}>
        <CalculatorPage />
      </MemoryRouter>,
    )
    expect(calcHtml).toContain('Simulasi Estimasi Biaya Sewa Kamar')
    expect(calcHtml).toContain('href="/rekomendasi"')
    expect(calcHtml).not.toContain('id="rekomendasi-ai"')

    const recHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/rekomendasi']}>
        <RecommendationPage />
      </MemoryRouter>,
    )
    expect(recHtml).toContain('Temukan Tipe Kamar yang Paling Cocok')
    expect(recHtml).toContain('id="rekomendasi-ai"')
    expect(recHtml).toContain('href="/kalkulator"')
  })
})
