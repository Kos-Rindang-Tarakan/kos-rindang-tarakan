import { Router } from "express";

import * as bookingsController from "@/controllers/bookings";
import { validate } from "@/middleware/validate";
import { bookingCodeParamsSchema, createBookingBodySchema } from "@/schemas/bookings";

const router = Router();

router.post("/", validate({ body: createBookingBodySchema }), bookingsController.createBooking);
router.get("/:booking_code", validate({ params: bookingCodeParamsSchema }), bookingsController.getBookingByCode);

export default router;
