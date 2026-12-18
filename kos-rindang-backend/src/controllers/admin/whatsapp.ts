import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import * as adminWhatsappService from "@/services/admin/whatsapp";

export const getWhatsAppSession: RequestHandler = async (_req, res) => {
  const data = await adminWhatsappService.getWhatsAppSession();
  sendOk(res, "Status sesi WhatsApp berhasil diambil", data);
};

export const ensureWhatsAppSession: RequestHandler = async (_req, res) => {
  const data = await adminWhatsappService.ensureWhatsAppSession();
  sendOk(res, "Sesi WhatsApp berhasil disiapkan", data);
};

export const getWhatsAppQr: RequestHandler = async (_req, res) => {
  const data = await adminWhatsappService.getWhatsAppQr();
  sendOk(res, "Kode QR berhasil dibuat", data);
};
