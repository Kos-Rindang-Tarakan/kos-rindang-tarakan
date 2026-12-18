import { Router } from "express";

import * as adminTicketsController from "@/controllers/admin/tickets";
import { requireAdmin } from "@/middleware/requireAdmin";
import { validate } from "@/middleware/validate";
import { ticketIdParamsSchema } from "@/schemas/tickets";

const router = Router();

router.use(requireAdmin);

router.get("/", adminTicketsController.listTickets);
router.patch("/:id/resolve", validate({ params: ticketIdParamsSchema }), adminTicketsController.resolveTicket);

export default router;
