import config from "@/config";
import { createAiClient } from "@/lib/aiClient";
import { getMakassarDateString } from "@/lib/date";
import * as bookingsRepository from "@/repositories/bookings";
import * as reviewsRepository from "@/repositories/reviews";
import * as roomsRepository from "@/repositories/rooms";
import * as ticketsRepository from "@/repositories/tickets";
import type { AiForecastResponse } from "@/schemas/aiClient";

export interface KpiSnapshot {
  total_rooms: number;
  occupied_rooms: number;
  available_rooms: number;
  occupancy_rate_percentage: number;
  rooms: Array<{ name: string; available_stock: number; soft_held_units: number }>;
  pending_bookings_count: number;
  open_tickets_count: number;
  positive_sentiment_percentage: number;
}

export interface OccupancyForecast {
  total_rooms: number;
  historical: AiForecastResponse["historical"];
  forecast: AiForecastResponse["forecast"];
  warnings: string[];
}

export async function getKpiSnapshot(): Promise<KpiSnapshot> {
  const [stockRows, pendingBookings, openTickets, sentimentCounts] = await Promise.all([
    roomsRepository.findRoomsWithStockCounts(),
    bookingsRepository.countBookingsByStatus("PENDING_SOFT_HOLD"),
    ticketsRepository.countTicketsByStatus("OPEN"),
    reviewsRepository.countSentiments()
  ]);

  const totalRooms = stockRows.reduce((sum, row) => sum + row.totalUnits, 0);
  const activeRooms = stockRows.reduce((sum, row) => sum + row.activeUnits, 0);
  const occupiedRooms = stockRows.reduce((sum, row) => sum + row.occupiedUnitCount, 0);

  return {
    total_rooms: totalRooms,
    occupied_rooms: occupiedRooms,
    available_rooms: Math.max(activeRooms - occupiedRooms, 0),
    occupancy_rate_percentage: activeRooms > 0 ? Math.round((occupiedRooms / activeRooms) * 1000) / 10 : 0,
    rooms: stockRows.map((row) => ({
      name: row.room.name,
      available_stock: Math.max(row.activeUnits - row.occupiedUnitCount, 0),
      soft_held_units: row.softHeldUnitCount
    })),
    pending_bookings_count: pendingBookings,
    open_tickets_count: openTickets,
    positive_sentiment_percentage:
      sentimentCounts.total > 0 ? Math.round((sentimentCounts.positive / sentimentCounts.total) * 1000) / 10 : 0
  };
}

export async function getAnalyticsKpi() {
  const { rooms: _rooms, ...kpi } = await getKpiSnapshot();
  return kpi;
}

export async function getOccupancyForecast(monthsAhead: number): Promise<OccupancyForecast> {
  const ai = await createAiClient(config.ai.baseUrl).forecast({
    months_ahead: monthsAhead,
    date: getMakassarDateString()
  });

  return {
    total_rooms: ai.total_rooms,
    historical: ai.historical,
    forecast: ai.forecast,
    warnings: ai.warnings
  };
}
