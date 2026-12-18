import config from "@/config";
import { db } from "@/db";
import { getMakassarDateString } from "@/lib/date";
import { AppError } from "@/lib/errors";
import * as addonsRepository from "@/repositories/addons";
import * as bookingsRepository from "@/repositories/bookings";
import * as reviewsRepository from "@/repositories/reviews";
import * as roomsRepository from "@/repositories/rooms";
import * as roomUnitsRepository from "@/repositories/roomUnits";
import type { CreateBookingInput } from "@/schemas/bookings";
import { calculatePricing, resolveAddonSelections } from "@/services/pricing";

export const SOFT_HOLD_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Ambiguous characters (0/O/1/I) excluded — codes are read aloud / typed by customers.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateBookingCode(): string {
  const date = getMakassarDateString().replaceAll("-", "");
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const suffix = [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");

  return `KRT-${date}-${suffix}`;
}

async function generateUniqueBookingCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateBookingCode();

    if (!(await bookingsRepository.bookingCodeExists(code))) {
      return code;
    }
  }

  throw new AppError("INTERNAL_SERVER_ERROR", "Failed to generate a unique booking code");
}

function buildWhatsAppConfirmUrl(bookingCode: string): string {
  const text = `Halo Admin Kos Rindang, saya ingin konfirmasi booking ${bookingCode}. Terima kasih.`;
  return `https://wa.me/${config.admin.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export async function createBooking(input: CreateBookingInput) {
  const room = await roomsRepository.findRoomById(input.room_id);

  if (!room) {
    throw new AppError("ROOM_NOT_FOUND", "Room not found");
  }

  const monthlyIds = [...new Set(input.addon_ids)];
  const allIds = [...new Set([...monthlyIds, ...input.daily_addons.map((line) => line.addon_id)])];
  const addonRows = await addonsRepository.findAddonsByIds(allIds);
  const addonById = new Map(addonRows.map((addon) => [addon.id, addon]));

  const { monthlyAddons, dailyAddons } = resolveAddonSelections({
    addonById,
    monthlyAddonIds: monthlyIds,
    dailyAddons: input.daily_addons.map((line) => ({
      addonId: line.addon_id,
      estimatedDays: line.estimated_days,
      quantity: line.quantity
    }))
  });

  const pricing = calculatePricing({
    roomMonthlyPrice: room.monthlyPrice,
    durationMonths: input.duration_months,
    monthlyAddons,
    dailyAddons
  });

  const bookingCode = await generateUniqueBookingCode();
  const now = new Date();
  const softHoldExpiresAt = new Date(now.getTime() + SOFT_HOLD_TTL_MS);

  const result = await db.transaction(async (tx) => {
    const lockedUnit = await roomUnitsRepository.findUnitByIdForUpdate(tx, input.unit_id);

    if (!lockedUnit) {
      throw new AppError("VALIDATION_ERROR", "Validation failed", [{ field: "unit_id", issue: "Room unit not found" }]);
    }

    if (lockedUnit.roomId !== input.room_id) {
      throw new AppError("VALIDATION_ERROR", "Validation failed", [
        { field: "unit_id", issue: "Room unit does not belong to the selected room type" }
      ]);
    }

    if (lockedUnit.status !== "ACTIVE") {
      throw new AppError("VALIDATION_ERROR", "Validation failed", [
        { field: "unit_id", issue: "Room unit is not available" }
      ]);
    }

    const occupying = await bookingsRepository.findActiveBookingByUnitId(tx, lockedUnit.id, now);

    if (occupying) {
      throw new AppError("ROOM_OUT_OF_STOCK", "Maaf, unit kamar ini baru saja terisi.");
    }

    const created = await bookingsRepository.insertBooking(tx, {
      bookingCode,
      status: "PENDING_SOFT_HOLD",
      customerName: input.customer_name,
      customerPhone: input.customer_phone,
      occupation: input.occupation,
      roomId: input.room_id,
      assignedUnitId: lockedUnit.id,
      checkInDate: input.check_in_date,
      durationMonths: input.duration_months,
      totalEstimatedCost: pricing.grandTotal,
      softHoldExpiresAt
    });

    await bookingsRepository.insertBookingAddons(
      tx,
      pricing.lines.map((line) => ({
        bookingId: created.id,
        addonId: line.addonId,
        unitPrice: line.unitPrice,
        pricingUnit: line.pricingUnit,
        quantity: line.quantity,
        billedPeriods: line.billedPeriods,
        amount: line.amount
      }))
    );

    return { booking: created, unitCode: lockedUnit.code };
  });

  return {
    booking_id: result.booking.id,
    booking_code: result.booking.bookingCode,
    status: result.booking.status,
    room_name: room.name,
    unit_code: result.unitCode,
    duration_months: result.booking.durationMonths,
    total_estimated_cost: result.booking.totalEstimatedCost,
    soft_hold_expires_at: result.booking.softHoldExpiresAt.toISOString(),
    whatsapp_confirm_url: buildWhatsAppConfirmUrl(result.booking.bookingCode)
  };
}

export async function getBookingByCode(bookingCode: string) {
  const found = await bookingsRepository.findBookingByCodeWithRoomName(bookingCode);

  if (!found) {
    throw new AppError("BOOKING_NOT_FOUND", "Kode pemesanan tidak ditemukan");
  }

  const { booking, roomName } = found;
  const existingReview =
    booking.status === "COMPLETED" ? await reviewsRepository.findReviewByBookingId(db, booking.id) : undefined;

  return {
    booking_code: booking.bookingCode,
    status: booking.status,
    room_name: roomName,
    unit_code: found.unitCode,
    customer_name: booking.customerName,
    check_in_date: booking.checkInDate,
    duration_months: booking.durationMonths,
    total_estimated_cost: booking.totalEstimatedCost,
    can_submit_review: booking.status === "COMPLETED" && !existingReview
  };
}
