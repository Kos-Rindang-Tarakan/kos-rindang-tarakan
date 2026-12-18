import { eq } from "drizzle-orm";

import { type DatabaseExecutor } from "@/db";
import {
  chatMessages,
  chatSessions,
  type ChatMessage,
  type ChatSession,
  type NewChatMessage,
  type NewChatSession
} from "@/db/schema/chat";

export async function findSessionById(executor: DatabaseExecutor, id: string): Promise<ChatSession | undefined> {
  const rows = await executor.select().from(chatSessions).where(eq(chatSessions.id, id)).limit(1);
  return rows[0];
}

export async function insertSession(executor: DatabaseExecutor, values: NewChatSession): Promise<void> {
  await executor.insert(chatSessions).values(values);
}

export async function updateSessionContext(
  executor: DatabaseExecutor,
  id: string,
  values: { bookingCode: string; userRoomNumber: string }
): Promise<void> {
  await executor.update(chatSessions).set(values).where(eq(chatSessions.id, id));
}

export async function insertMessage(executor: DatabaseExecutor, values: NewChatMessage): Promise<ChatMessage> {
  const [message] = await executor.insert(chatMessages).values(values).returning();
  return message!;
}
