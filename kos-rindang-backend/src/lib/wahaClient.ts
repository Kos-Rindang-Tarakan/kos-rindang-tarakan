import axios, { type AxiosAdapter } from "axios";

import { wahaQrCodeSchema, wahaSessionStatusSchema, type WahaSessionStatus } from "@/schemas/whatsapp";

// Starting session can take more than 30 seconds if WAHA needs to scan the QR code, so we set a generous timeout.
export const WAHA_TIMEOUT_MS = 30_000;
export const WAHA_SESSION_NAME = "admin-kos-rindang-session";

export interface WahaClient {
  sendText: (chatId: string, text: string) => Promise<void>;
  sendSeen: (chatId: string, messageId: string) => Promise<void>;
  startTyping: (chatId: string) => Promise<void>;
  stopTyping: (chatId: string) => Promise<void>;
  getSessionStatus: () => Promise<WahaSessionStatus>;
  createSession: (webhookUrl: string) => Promise<void>;
  startSession: () => Promise<void>;
  restartSession: () => Promise<void>;
  getQrCode: () => Promise<string>;
}

// Factory only (no module-level singleton), mirroring createAiClient:
// the service reads config and passes credentials in, keeping this
// module config-free and unit-testable via an injected adapter.
export function createWahaClient(baseUrl: string, apiKey: string, adapter?: AxiosAdapter): WahaClient {
  const http = axios.create({
    baseURL: baseUrl.replace(/\/+$/, ""),
    timeout: WAHA_TIMEOUT_MS,
    headers: { "X-Api-Key": apiKey, "Content-Type": "application/json" },
    ...(adapter ? { adapter } : {})
  });

  return {
    sendText: async (chatId, text) => {
      await http.post("/api/sendText", { session: WAHA_SESSION_NAME, chatId, text });
    },
    sendSeen: async (chatId, messageId) => {
      await http.post("/api/sendSeen", { session: WAHA_SESSION_NAME, chatId, messageIds: [messageId] });
    },
    startTyping: async (chatId) => {
      await http.post("/api/startTyping", { session: WAHA_SESSION_NAME, chatId });
    },
    stopTyping: async (chatId) => {
      await http.post("/api/stopTyping", { session: WAHA_SESSION_NAME, chatId });
    },
    getSessionStatus: async () => {
      try {
        const { data } = await http.get(`/api/sessions/${WAHA_SESSION_NAME}`);
        return wahaSessionStatusSchema.parse(data);
      } catch (error) {
        // WAHA answers 404 for a session that was never created; that is a
        // state, not a failure — the service layer decides what to do.
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          return { name: WAHA_SESSION_NAME, status: "NOT_CREATED" };
        }
        throw error;
      }
    },
    createSession: async (webhookUrl) => {
      await http.post("/api/sessions/", {
        name: WAHA_SESSION_NAME,
        config: {
          webhooks: [
            {
              url: webhookUrl,
              events: ["message"],
              hmac: { key: apiKey },
              retries: { policy: "exponential", delaySeconds: 2, attempts: 4 }
            }
          ]
        }
      });
    },
    startSession: async () => {
      await http.post(`/api/sessions/${WAHA_SESSION_NAME}/start`);
    },
    restartSession: async () => {
      await http.post(`/api/sessions/${WAHA_SESSION_NAME}/restart`);
    },
    getQrCode: async () => {
      const { data } = await http.get(`/api/${WAHA_SESSION_NAME}/auth/qr`, {
        params: { format: "image" },
        headers: {
          Accept: "application/json"
        }
      });

      const parsed = wahaQrCodeSchema.parse(data);
      return `data:${parsed.mimetype};base64,${parsed.data}`;
    }
  };
}
