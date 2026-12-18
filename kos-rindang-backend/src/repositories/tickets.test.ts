import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { db } from "@/db";
import * as ticketsRepository from "@/repositories/tickets";
import { createTestDatabase, truncateAll } from "@/test/db";

beforeAll(createTestDatabase);
beforeEach(truncateAll);

describe("tickets repository", () => {
  test("counts by status and resolves only from OPEN", async () => {
    await ticketsRepository.insertTicket(db, { senderContact: "sess-1", message: "one" });
    await ticketsRepository.insertTicket(db, { senderContact: "sess-2", message: "two" });
    const resolved = await ticketsRepository.insertTicket(db, {
      senderContact: "sess-3",
      message: "three",
      status: "RESOLVED",
      resolvedAt: new Date()
    });

    expect(await ticketsRepository.countTicketsByStatus("OPEN")).toBe(2);
    expect(await ticketsRepository.countTicketsByStatus("RESOLVED")).toBe(1);

    const resolvedAt = new Date();
    const updated = await ticketsRepository.updateTicketStatusIfCurrent(db, resolved.id, "OPEN", {
      status: "RESOLVED",
      resolvedAt
    });
    expect(updated).toBeUndefined();

    const [first] = await ticketsRepository.listTickets();
    expect(first?.id).toBe(resolved.id);
  });

  test("conditional resolve stamps resolvedAt exactly once", async () => {
    const ticket = await ticketsRepository.insertTicket(db, { senderContact: "sess-9", message: "lantai bocor" });

    const resolvedAt = new Date();
    const updated = await ticketsRepository.updateTicketStatusIfCurrent(db, ticket.id, "OPEN", {
      status: "RESOLVED",
      resolvedAt
    });

    expect(updated?.status).toBe("RESOLVED");
    expect(updated?.resolvedAt?.getTime()).toBe(resolvedAt.getTime());
    expect(await ticketsRepository.countTicketsByStatus("OPEN")).toBe(0);
  });
});
