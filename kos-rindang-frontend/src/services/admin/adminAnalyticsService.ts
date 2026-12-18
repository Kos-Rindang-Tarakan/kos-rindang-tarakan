import { DS_SERVICE_TIMEOUT_MS, axiosClient } from '../../api/axiosClient.ts'
import mockForecastData from '../../mocks/admin/forecast.json'
import type { AdminKpiData, OccupancyForecastData } from '../../types/admin.ts'
import { ApiRequestError, type ApiResponse } from '../../types/api.ts'
import {
  USE_MOCK,
  readMockAdminBookings,
  readMockAdminReviews,
  readMockAdminTickets,
  readMockRooms,
  simulateLatency,
} from '../mockHelper.ts'

export async function getAdminKpi(): Promise<AdminKpiData> {
  if (USE_MOCK) {
    await simulateLatency(180)
    const rooms = readMockRooms()
    const bookings = readMockAdminBookings()
    const tickets = readMockAdminTickets()
    const reviews = readMockAdminReviews()

    const totalRooms = rooms.reduce((sum, item) => sum + item.total_units, 0)
    const availableRooms = rooms.reduce(
      (sum, item) => sum + item.available_stock,
      0,
    )
    const occupiedRooms = Math.max(0, totalRooms - availableRooms)
    const occupancyRate =
      totalRooms > 0 ? Number(((occupiedRooms / totalRooms) * 100).toFixed(1)) : 0

    const pendingBookingsCount = bookings.filter(
      (item) => item.status === 'PENDING_SOFT_HOLD',
    ).length
    const openTicketsCount = tickets.filter(
      (item) => item.status === 'OPEN',
    ).length

    const positiveReviewsCount = reviews.filter(
      (item) => item.sentiment === 'POSITIF',
    ).length
    const positiveSentimentPercentage =
      reviews.length > 0
        ? Number(((positiveReviewsCount / reviews.length) * 100).toFixed(1))
        : 0

    return {
      total_rooms: totalRooms,
      occupied_rooms: occupiedRooms,
      available_rooms: availableRooms,
      occupancy_rate_percentage: occupancyRate,
      pending_bookings_count: pendingBookingsCount,
      open_tickets_count: openTicketsCount,
      positive_sentiment_percentage: positiveSentimentPercentage,
    }
  }

  const response = await axiosClient.get<ApiResponse<AdminKpiData>>(
    '/admin/analytics/kpi',
  )
  return response.data.data
}

export async function getOccupancyForecast(
  monthsAhead = 3,
): Promise<OccupancyForecastData> {
  if (USE_MOCK) {
    await simulateLatency(260)
    if (!Number.isInteger(monthsAhead) || monthsAhead < 1 || monthsAhead > 6) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', [
        { field: 'months_ahead', issue: 'Jumlah bulan prediksi antara 1–6' },
      ])
    }

    const base = mockForecastData as OccupancyForecastData
    return {
      total_rooms: base.total_rooms,
      historical: base.historical,
      forecast: base.forecast.slice(0, monthsAhead),
      warnings: base.warnings ?? [],
    }
  }

  const response = await axiosClient.get<ApiResponse<OccupancyForecastData>>(
    '/admin/analytics/forecast',
    {
      params: { months_ahead: monthsAhead },
      timeout: DS_SERVICE_TIMEOUT_MS,
    },
  )
  const data = response.data.data
  return {
    ...data,
    warnings: data.warnings ?? [],
  }
}
