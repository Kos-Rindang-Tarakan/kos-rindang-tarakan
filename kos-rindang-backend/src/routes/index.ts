import { Router } from "express";

import addonsRouter from "@/routes/addons";
import adminAddonsRouter from "@/routes/admin/addons";
import adminAnalyticsRouter from "@/routes/admin/analytics";
import adminBookingsRouter from "@/routes/admin/bookings";
import adminImagesRouter from "@/routes/admin/images";
import adminReviewsRouter from "@/routes/admin/reviews";
import adminRoomsRouter from "@/routes/admin/rooms";
import adminTicketsRouter from "@/routes/admin/tickets";
import adminWhatsappRouter from "@/routes/admin/whatsapp";
import bookingsRouter from "@/routes/bookings";
import chatRouter from "@/routes/chat";
import healthRouter from "@/routes/health";
import recommendationsRouter from "@/routes/recommendations";
import reviewsRouter from "@/routes/reviews";
import roomsRouter from "@/routes/rooms";
import whatsappRouter from "@/routes/whatsapp";

const router = Router();

router.use("/health", healthRouter);
router.use("/rooms", roomsRouter);
router.use("/addons", addonsRouter);
router.use("/bookings", bookingsRouter);
router.use("/reviews", reviewsRouter);
router.use("/chat", chatRouter);
router.use("/recommendations", recommendationsRouter);
router.use("/webhook/whatsapp", whatsappRouter);

// Admin endpoints
router.use("/admin/analytics", adminAnalyticsRouter);
router.use("/admin/whatsapp", adminWhatsappRouter);
router.use("/admin/bookings", adminBookingsRouter);
router.use("/admin/rooms/images", adminImagesRouter);
router.use("/admin/rooms", adminRoomsRouter);
router.use("/admin/addons", adminAddonsRouter);
router.use("/admin/reviews", adminReviewsRouter);
router.use("/admin/tickets", adminTicketsRouter);

export default router;
