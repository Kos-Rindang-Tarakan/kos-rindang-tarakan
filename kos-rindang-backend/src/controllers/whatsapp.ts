import type { RequestHandler } from "express";

import { logger } from "@/lib/logger";
import { wahaWebhookSchema } from "@/schemas/whatsapp";
import { processAdminWhatsAppMessage } from "@/services/whatsapp";

// Signature already verified by middleware; WAHA only reads the status
// code, so this handler answers in plain JSON and acks before processing.
export const handleWhatsAppWebhook: RequestHandler = async (req, res) => {
  const parsed = wahaWebhookSchema.safeParse(req.body);
  const payload = parsed.success ? parsed.data.payload : undefined;
  const text = payload?.body?.trim() || payload?.text?.body?.trim();

  if (
    !parsed.success ||
    (parsed.data.event && parsed.data.event !== "message") ||
    !payload?.from ||
    !text ||
    payload.fromMe
  ) {
    res.status(200).json({ received: false });
    return;
  }

  res.status(200).json({ received: true });

  const senderCandidates = [payload.from, payload._data?.key?.remoteJidAlt, payload._data?.key?.remoteJid].filter(
    (value): value is string => Boolean(value)
  );

  void processAdminWhatsAppMessage({
    chatId: payload.from,
    senderCandidates,
    messageId: payload.id,
    body: text
  }).catch((error) => {
    logger.error("WhatsApp admin message processing failed", error);
  });
};
