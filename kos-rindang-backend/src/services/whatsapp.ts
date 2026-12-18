import config from "@/config";
import { db } from "@/db";
import { createAiClient } from "@/lib/aiClient";
import { logger } from "@/lib/logger";
import { createWahaClient } from "@/lib/wahaClient";
import * as chatRepository from "@/repositories/chat";
import { getKpiSnapshot } from "@/services/admin/analytics";

export interface AdminWhatsAppMessage {
  chatId: string;
  senderCandidates: string[];
  messageId?: string;
  body: string;
}

const INFORMATION_MAX_CHARS = 8000;

function normalizePhone(value: string): string {
  return value.split("@")[0]?.replace(/\D/g, "") ?? "";
}

function isAdminSender(candidates: string[]): boolean {
  return candidates.some((candidate) => normalizePhone(candidate) === config.admin.whatsappNumber);
}

async function bestEffort(label: string, action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (error) {
    logger.warn(`WAHA ${label} failed`, error);
  }
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function processAdminWhatsAppMessage(input: AdminWhatsAppMessage): Promise<void> {
  if (!isAdminSender(input.senderCandidates)) return;

  const sessionId = `wa-admin-${config.admin.whatsappNumber}`;
  const waha = createWahaClient(config.waha.baseUrl, config.waha.apiKey);

  await db.transaction(async (tx) => {
    const existing = await chatRepository.findSessionById(tx, sessionId);

    if (!existing) {
      await chatRepository.insertSession(tx, { id: sessionId });
    }

    await chatRepository.insertMessage(tx, {
      sessionId,
      role: "USER",
      content: input.body
    });
  });

  // Anti-blocking sequence (WAHA docs): seen first, typing around the reply.
  if (input.messageId) {
    await bestEffort("sendSeen", () => waha.sendSeen(input.chatId, input.messageId as string));
  }

  const information = JSON.stringify(await getKpiSnapshot()).slice(0, INFORMATION_MAX_CHARS);

  const ai = await createAiClient(config.ai.baseUrl).whatsappChat({
    message: input.body,
    information
  });

  await db.transaction(async (tx) => {
    await chatRepository.insertMessage(tx, {
      sessionId,
      role: "ASSISTANT",
      content: ai.reply,
      llmProvider: ai.llm_provider,
      ticketCreated: false
    });
  });

  await bestEffort("startTyping", () => waha.startTyping(input.chatId));
  await delay(Math.min(4000, 800 + ai.reply.length * 15 + Math.random() * 800));
  await bestEffort("stopTyping", () => waha.stopTyping(input.chatId));

  await waha.sendText(input.chatId, ai.reply);
}
