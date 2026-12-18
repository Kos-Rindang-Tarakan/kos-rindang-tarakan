import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CreateBookingInput } from "@/schemas/bookings";
import * as bookingsService from "@/services/bookings";

export const createBooking: RequestHandler<{}, {}, CreateBookingInput> = async (req, res) => {
  const data = await bookingsService.createBooking(req.body);
  sendOk(res, "Pengajuan booking berhasil dibuat dengan proteksi Soft-Hold", data, 201);
};

export const getBookingByCode: RequestHandler<{ booking_code: string }> = async (req, res) => {
  const data = await bookingsService.getBookingByCode(req.params.booking_code);
  sendOk(res, "Status pemesanan ditemukan", data);
};
