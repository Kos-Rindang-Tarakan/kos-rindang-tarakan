import config from "@/config";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { createWahaClient, type WahaClient } from "@/lib/wahaClient";

export interface WhatsAppSessionInfo {
  name: string;
  status: string;
}

export interface WhatsAppQr {
  status: string;
  qr: string | null;
}

function toGatewayError(error: unknown): AppError {
  logger.error("WhatsApp gateway request failed", error);
  return new AppError("SERVICE_UNAVAILABLE", "WhatsApp gateway is unavailable");
}

export async function getWhatsAppSession(): Promise<WhatsAppSessionInfo> {
  try {
    return await createWahaClient(config.waha.baseUrl, config.waha.apiKey).getSessionStatus();
  } catch (error) {
    throw toGatewayError(error);
  }
}

export async function ensureWhatsAppSession(): Promise<WhatsAppSessionInfo> {
  const waha: WahaClient = createWahaClient(config.waha.baseUrl, config.waha.apiKey);

  try {
    let status = await waha.getSessionStatus();

    if (status.status === "NOT_CREATED") {
      await waha.createSession(config.waha.webhookUrl);
      await waha.startSession();
    } else if (status.status === "STOPPED") {
      await waha.startSession();
    } else if (status.status === "FAILED") {
      await waha.restartSession();
    }

    status = await waha.getSessionStatus();
    return status;
  } catch (error) {
    throw toGatewayError(error);
  }
}

export async function getWhatsAppQr(): Promise<WhatsAppQr> {
  const waha: WahaClient = createWahaClient(config.waha.baseUrl, config.waha.apiKey);

  try {
    let status = await waha.getSessionStatus();

    if (status.status === "NOT_CREATED" || status.status === "STOPPED" || status.status === "FAILED") {
      status = await ensureWhatsAppSession();
    }

    if (status.status === "WORKING") {
      return { status: status.status, qr: null };
    }

    const qr = await waha.getQrCode();
    return { status: status.status, qr };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw toGatewayError(error);
  }
}
