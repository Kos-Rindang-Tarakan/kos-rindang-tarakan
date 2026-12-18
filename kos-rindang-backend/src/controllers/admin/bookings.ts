import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { AdminListBookingsInput, ApproveBookingInput, RejectBookingInput } from "@/schemas/bookings";
import * as adminBookingsService from "@/services/admin/bookings";

export const listBookings: RequestHandler<{}, {}, {}, Record<string, string | string[] | undefined>> = async (
  req,
  res
) => {
  const data = await adminBookingsService.listBookings(req.query as unknown as AdminListBookingsInput);
  sendOk(res, "Daftar booking berhasil diambil", data);
};

export const approveBooking: RequestHandler<{ id: string }, {}, ApproveBookingInput> = async (req, res) => {
  const data = await adminBookingsService.approveBooking(req.params.id, req.body);
  sendOk(res, "Booking disetujui dan stok kamar berhasil dikurangi 1 unit", data);
};

export const rejectBooking: RequestHandler<{ id: string }, {}, RejectBookingInput> = async (req, res) => {
  const data = await adminBookingsService.rejectBooking(req.params.id, req.body);
  sendOk(res, "Booking ditolak dan slot Soft-Hold dilepaskan", data);
};

export const completeBooking: RequestHandler<{ id: string }> = async (req, res) => {
  const data = await adminBookingsService.completeBooking(req.params.id);
  sendOk(res, "Masa sewa ditandai selesai (COMPLETED)", data);
};
