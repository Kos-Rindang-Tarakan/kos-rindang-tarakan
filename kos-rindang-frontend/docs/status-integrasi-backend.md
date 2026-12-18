# Status Integrasi Frontend ↔ Backend & API Spec (`kos-rindang-frontend`)

**Terakhir Diperbarui:** 15 Desember 2026, 06:50 WITA (`2026-12-15T06:50:00+07:00`)  
**Branch Frontend:** `farrel`  
**Target API Lokal:** `http://localhost:3001/api/v1` (`VITE_USE_MOCK=false`)

Dokumen ini merangkum status integrasi seluruh modul frontend (`kos-rindang-frontend`) terhadap `kos-rindang-backend` (`v1.0.0`), `kos-rindang-api-spec`, dan `ai-service`.

---

## 1. Status Modul Endpoint Backend

| Modul API Spec | Endpoint Utama (`{{baseUrl}}`) | Status di Backend (`v1.0.0`) | Status di Frontend (`farrel`) |
| :--- | :--- | :--- | :--- |
| **`1_Authentication`** | `POST /auth/sign-in/email`, `GET /auth/get-session`, `POST /auth/sign-out` | Aktif | Terintegrasi (`authService`, `useAuthStore`, `LoginPage`). |
| **`2_Katalog_Kamar_Kalkulator_Publik`** | `GET /rooms`, `/rooms/:id`, `/rooms/:id/units`, `/rooms/compare`, `GET /addons`, `POST /rooms/calculate` | Aktif | Terintegrasi (`roomService`, `useRoomStore`, `useCalculatorStore`). |
| **`3_Rekomendasi_Kamar_AI_Publik`** | `POST /recommendations` | Aktif (tanpa field `note`) | Tersinkronisasi ([`recommendationService`](../src/services/recommendationService.ts), [`RecommendationList`](../src/components/calculator/RecommendationList.tsx)). |
| **`4_Pemesanan_Mandiri_Booking_Publik`** | `POST /bookings`, `GET /bookings/:booking_code` | Aktif (`unit_id` wajib, response termasuk `unit_code`) | Terintegrasi ([`bookingService`](../src/services/bookingService.ts), [`BookingModal`](../src/components/modals/BookingModal.tsx), [`BookingStatusCard`](../src/components/tracking/BookingStatusCard.tsx)). |
| **`5_Manajemen_Booking_PMS_Admin`** | `GET /admin/bookings`, `PATCH .../approve`, `reject`, `complete` | Aktif (response list menyertakan `unit_code`) | Terintegrasi ([`adminBookingService`](../src/services/admin/adminBookingService.ts), [`BookingTable`](../src/components/admin/BookingTable.tsx)). |
| **`6_Ulasan_Pasca-Sewa_Sentimen`** | `POST /reviews`, `GET /admin/reviews`, `POST /admin/reviews/backfill-sentiment` | Aktif (sentiment enrichment otomatis + backfill) | Terintegrasi ([`reviewService`](../src/services/reviewService.ts), [`adminReviewService`](../src/services/admin/adminReviewService.ts), [`AdminReviewsPage`](../src/pages/admin/AdminReviewsPage.tsx)). |
| **`7_Chatbot_Web_Widget_RAG`** | `POST /chat` | Aktif (web widget only) | Terintegrasi ([`chatService`](../src/services/chatService.ts), [`ChatWidget`](../src/components/chat/ChatWidget.tsx)); riwayat percakapan disimpan in-memory per sesi di client. |
| **`8_Tiket_Keluhan_Analitik_Bisnis_Admin`** | `GET /admin/tickets`, `PATCH /admin/tickets/:id/resolve`, `GET /admin/analytics/kpi`, `GET /admin/analytics/forecast` | Aktif (`forecast` menerima `months_ahead` `1..6`, mengembalikan `{ total_rooms, historical, forecast, warnings }`) | Tersinkronisasi ([`adminAnalyticsService`](../src/services/admin/adminAnalyticsService.ts), [`ForecastChartCard`](../src/components/admin/ForecastChartCard.tsx), [`AdminTicketsPage`](../src/pages/admin/AdminTicketsPage.tsx)). |
| **`9_Master_Data_Kamar_Add-ons_Admin`** | `POST/PATCH/DELETE /admin/rooms`, `/admin/rooms/:id/units`, `/admin/addons`, `POST /admin/rooms/images/presign` | Aktif (`POST/PATCH /admin/rooms` tidak memakai `total_units`; jumlah unit dihitung dari `room_units`) | Tersinkronisasi ([`adminMasterService`](../src/services/admin/adminMasterService.ts), [`RoomFormModal`](../src/components/admin/RoomFormModal.tsx), [`RoomUnitsModal`](../src/components/admin/RoomUnitsModal.tsx)). |
| **`11_Webhook_WhatsApp_Admin`** | `GET/POST /admin/whatsapp/session`, `GET /admin/whatsapp/qr` (`POST /webhook/whatsapp` hanya dipanggil WAHA) | Aktif | Terintegrasi ([`adminWhatsappService`](../src/services/admin/adminWhatsappService.ts), [`useAdminWhatsappStore`](../src/stores/admin/useAdminWhatsappStore.ts), [`AdminWhatsappPage`](../src/pages/admin/AdminWhatsappPage.tsx) di `/admin/whatsapp`). |

---

## 2. Catatan Infrastruktur & Konfigurasi Lokal

1. **Resolusi Gambar Kamar S3/RustFS**:
   - Endpoint `GET /rooms` & `GET /rooms/:id` mengembalikan `thumbnail_key` dan `gallery_keys` dalam bentuk key relatif (`rooms/<room_id>/<uuid>.webp`) atau `null`/`[]`.
   - Frontend me-resolve key tersebut memakai `VITE_S3_PUBLIC_BASE_URL` di [`resolveRoomImageSrc`](../src/utils/image/roomImage.ts) dan menampilkan placeholder `placehold.co` pada mode live bila gambar belum tersedia.
   - Upload browser (`PUT` presigned URL) memerlukan bucket CORS dan public-read policy yang aktif pada S3/RustFS lokal.
2. **Riwayat Chat Widget**:
   - `kos-rindang-api-spec` belum menyediakan endpoint `GET` riwayat chat berdasarkan `session_id`, sehingga riwayat pesan web widget tetap dikelola di client lewat [`useChatStore`](../src/stores/useChatStore.ts).
3. **Catatan Sinkronisasi Request Body**:
   - Pada `POST /chat`, `kos-rindang-backend` menerima field opsional `booking_code`, namun `ChatWidget` sementara tetap mengikuti kontrak `kos-rindang-api-spec` (`session_id` dan `message`).
   - Pada `POST /admin/rooms` dan `PATCH /admin/rooms/:id`, `RoomFormModal` tidak lagi mengirim `total_units` agar selaras dengan schema backend (`total_units` dikelola melalui `Kelola Unit`).
