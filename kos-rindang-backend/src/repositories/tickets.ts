import { and, desc, eq, sql } from "drizzle-orm";

import { db, type DatabaseExecutor } from "@/db";
import { tickets, type NewTicket, type Ticket } from "@/db/schema/tickets";

export type TicketStatus = Ticket["status"];

export interface TicketStatusUpdate {
  status: TicketStatus;
  resolvedAt: Date;
}

export async function insertTicket(executor: DatabaseExecutor, values: NewTicket): Promise<Ticket> {
  const [ticket] = await executor.insert(tickets).values(values).returning();
  return ticket!;
}

export async function listTickets(): Promise<Ticket[]> {
  return db.select().from(tickets).orderBy(desc(tickets.createdAt));
}

export async function findTicketById(id: string): Promise<Ticket | undefined> {
  const rows = await db.select().from(tickets).where(eq(tickets.id, id)).limit(1);
  return rows[0];
}

// Authoritative double-click guard: only transitions from OPEN.
export async function updateTicketStatusIfCurrent(
  executor: DatabaseExecutor,
  id: string,
  fromStatus: TicketStatus,
  values: TicketStatusUpdate
): Promise<Ticket | undefined> {
  const [ticket] = await executor
    .update(tickets)
    .set(values)
    .where(and(eq(tickets.id, id), eq(tickets.status, fromStatus)))
    .returning();

  return ticket;
}

export async function countTicketsByStatus(status: TicketStatus): Promise<number> {
  const rows = await db
    .select({ value: sql<number>`count(*)` })
    .from(tickets)
    .where(eq(tickets.status, status));

  return Number(rows[0]?.value ?? 0);
}
