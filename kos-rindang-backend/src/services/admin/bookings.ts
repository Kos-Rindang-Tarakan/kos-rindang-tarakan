import { db } from "@/db";
import { AppError } from "@/lib/errors";
import * as adminBookingsRepository from "@/repositories/admin/bookings";
import * as roomsRepository from "@/repositories/rooms";
import type { AdminListBookingsInput, ApproveBookingInput, RejectBookingInput } from "@/schemas/bookings";

export interface AdminBookingListItem {
  id: string;
  booking_code: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  occupation: string;
  room_id: string;
  unit_code: string | null;
  room_name: string;
  check_in_date: string;
  duration_months: number;
  total_estimated_cost: number;
  created_at: string;
}

export async function listBookings(input: AdminListBookingsInput) {
  const { bookings, total } = await adminBookingsRepository.listBookings({
    status: input.status,
    limit: input.limit,
    offset: (input.page - 1) * input.limit
  });

  const items: AdminBookingListItem[] = bookings.map(({ booking, roomName, unitCode }) => ({
    id: booking.id,
    booking_code: booking.bookingCode,
    status: booking.status,
    customer_name: booking.customerName,
    customer_phone: booking.customerPhone,
    occupation: booking.occupation,
    room_id: booking.roomId,
    room_name: roomName,
    unit_code: unitCode,
    check_in_date: booking.checkInDate,
    duration_months: booking.durationMonths,
    total_estimated_cost: booking.totalEstimatedCost,
    created_at: booking.createdAt.toISOString()
  }));

  return {
    items,
    pagination: {
      page: input.page,
      limit: input.limit,
      total_items: total,
      // Ceiling division to calculate total pages, ensuring at least 1 page is returned even if there are no items
      total_pages: total > 0 ? Math.ceil(total / input.limit) : 1
    }
  };
}

export async function approveBooking(bookingId: string, input: ApproveBookingInput) {
  const now = new Date();

  const result = await db.transaction(async (tx) => {
    const booking = await adminBookingsRepository.findBookingById(tx, bookingId);

    if (!booking) {
      throw new AppError("BOOKING_NOT_FOUND", "Data pemesanan tidak ditemukan");
    }

    if (booking.status !== "PENDING_SOFT_HOLD") {
      throw new AppError("BOOKING_ALREADY_PROCESSED", "Pemesanan sudah diproses sebelumnya");
    }

    if (booking.softHoldExpiresAt <= now) {
      throw new AppError("BOOKING_ALREADY_PROCESSED", "Soft-Hold pemesanan telah kedaluwarsa");
    }

    const lockedRoom = await roomsRepository.findRoomByIdForUpdate(tx, booking.roomId);

    if (!lockedRoom) {
      throw new AppError("ROOM_NOT_FOUND", "Room not found");
    }

    const updated = await adminBookingsRepository.updateBookingStatusIfCurrent(tx, booking.id, "PENDING_SOFT_HOLD", {
      status: "APPROVED",
      ...(input.admin_note !== undefined ? { adminNote: input.admin_note } : {})
    });

    if (!updated) {
      throw new AppError("BOOKING_ALREADY_PROCESSED", "Pemesanan sudah diproses sebelumnya");
    }

    const counts = await roomsRepository.findRoomStockCounts(lockedRoom.id, now, tx);

    return {
      booking: updated,
      remainingStock: Math.max(counts.activeUnits - counts.occupiedUnitCount, 0)
    };
  });

  return {
    booking_id: result.booking.id,
    booking_code: result.booking.bookingCode,
    status: result.booking.status,
    room_id: result.booking.roomId,
    remaining_stock: result.remainingStock
  };
}

export async function rejectBooking(bookingId: string, input: RejectBookingInput) {
  const booking = await adminBookingsRepository.findBookingById(db, bookingId);

  if (!booking) {
    throw new AppError("BOOKING_NOT_FOUND", "Data pemesanan tidak ditemukan");
  }

  if (booking.status !== "PENDING_SOFT_HOLD") {
    throw new AppError("BOOKING_ALREADY_PROCESSED", "Pemesanan sudah diproses sebelumnya");
  }

  const updated = await adminBookingsRepository.updateBookingStatusIfCurrent(db, booking.id, "PENDING_SOFT_HOLD", {
    status: "REJECTED",
    rejectionReason: input.reason
  });

  if (!updated) {
    throw new AppError("BOOKING_ALREADY_PROCESSED", "Pemesanan sudah diproses sebelumnya");
  }

  return {
    booking_id: updated.id,
    status: updated.status
  };
}

export async function completeBooking(bookingId: string) {
  const booking = await adminBookingsRepository.findBookingById(db, bookingId);

  if (!booking) {
    throw new AppError("BOOKING_NOT_FOUND", "Data pemesanan tidak ditemukan");
  }

  if (booking.status !== "APPROVED") {
    throw new AppError("INVALID_STATUS_TRANSITION", "Hanya pemesanan berstatus APPROVED yang dapat diselesaikan");
  }

  const updated = await adminBookingsRepository.updateBookingStatusIfCurrent(db, booking.id, "APPROVED", {
    status: "COMPLETED"
  });

  if (!updated) {
    throw new AppError("INVALID_STATUS_TRANSITION", "Hanya pemesanan berstatus APPROVED yang dapat diselesaikan");
  }

  return {
    booking_id: updated.id,
    booking_code: updated.bookingCode,
    status: updated.status
  };
}
