import { db } from "@/db";
import type { Ticket } from "@/db/schema/tickets";
import { AppError } from "@/lib/errors";
import * as ticketsRepository from "@/repositories/tickets";

export interface AdminTicket {
  id: string;
  sender_contact: string;
  message: string;
  priority: string | null;
  category: string | null;
  room_number: string | null;
  summary: string | null;
  status: string;
  resolved_at: string | null;
  created_at: string;
}

function toAdminTicket(ticket: Ticket): AdminTicket {
  return {
    id: ticket.id,
    sender_contact: ticket.senderContact,
    message: ticket.message,
    priority: ticket.priority,
    category: ticket.category,
    room_number: ticket.roomNumber,
    summary: ticket.summary,
    status: ticket.status,
    resolved_at: ticket.resolvedAt?.toISOString() ?? null,
    created_at: ticket.createdAt.toISOString()
  };
}

export async function listTickets(): Promise<AdminTicket[]> {
  const rows = await ticketsRepository.listTickets();
  return rows.map(toAdminTicket);
}

export async function resolveTicket(ticketId: string) {
  const ticket = await ticketsRepository.findTicketById(ticketId);

  if (!ticket) {
    throw new AppError("TICKET_NOT_FOUND", "Tiket keluhan tidak ditemukan");
  }

  if (ticket.status !== "OPEN") {
    throw new AppError("TICKET_ALREADY_RESOLVED", "Tiket keluhan ini sudah berstatus selesai");
  }

  const updated = await ticketsRepository.updateTicketStatusIfCurrent(db, ticket.id, "OPEN", {
    status: "RESOLVED",
    resolvedAt: new Date()
  });

  if (!updated) {
    throw new AppError("TICKET_ALREADY_RESOLVED", "Tiket keluhan ini sudah berstatus selesai");
  }

  return {
    id: updated.id,
    status: updated.status
  };
}
