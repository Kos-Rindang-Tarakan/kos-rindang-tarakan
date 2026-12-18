import { Router } from "express";

import * as adminBookingsController from "@/controllers/admin/bookings";
import { requireAdmin } from "@/middleware/requireAdmin";
import { validate } from "@/middleware/validate";
import {
  adminListBookingsQuerySchema,
  approveBookingBodySchema,
  bookingIdParamsSchema,
  rejectBookingBodySchema
} from "@/schemas/bookings";

const router = Router();

router.use(requireAdmin);

router.get("/", validate({ query: adminListBookingsQuerySchema }), adminBookingsController.listBookings);
router.patch(
  "/:id/approve",
  validate({ params: bookingIdParamsSchema, body: approveBookingBodySchema }),
  adminBookingsController.approveBooking
);
router.patch(
  "/:id/reject",
  validate({ params: bookingIdParamsSchema, body: rejectBookingBodySchema }),
  adminBookingsController.rejectBooking
);
router.patch("/:id/complete", validate({ params: bookingIdParamsSchema }), adminBookingsController.completeBooking);

export default router;
