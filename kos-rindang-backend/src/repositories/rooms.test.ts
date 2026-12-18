import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import * as roomsRepository from "@/repositories/rooms";
import { createTestDatabase, truncateAll } from "@/test/db";
import { insertBooking, insertRoom, insertUnit } from "@/test/fixtures";

beforeAll(createTestDatabase);
beforeEach(truncateAll);

describe("findRoomsWithStockCounts", () => {
  test("derives unit counts and occupancy from unit assignments", async () => {
    const cheap = await insertRoom({ name: "Cheap", monthlyPrice: 500_000 });
    const room = await insertRoom({ name: "Main", monthlyPrice: 1_000_000 });

    const u1 = await insertUnit(room.id, "A1");
    const u2 = await insertUnit(room.id, "A2");
    const u3 = await insertUnit(room.id, "A3");
    await insertUnit(room.id, "A4", "INACTIVE");

    await insertBooking(room.id, u1.id, { status: "APPROVED" });
    await insertBooking(room.id, u2.id, { status: "PENDING_SOFT_HOLD" }); // unexpired by default fixture
    await insertBooking(room.id, u3.id, {
      status: "PENDING_SOFT_HOLD",
      softHoldExpiresAt: new Date(Date.now() - 60 * 60 * 1000) // expired: does not occupy
    });
    await insertBooking(room.id, u1.id, { status: "COMPLETED" }); // history: does not occupy

    const rows = await roomsRepository.findRoomsWithStockCounts();

    expect(rows.map((r) => r.room.name)).toEqual(["Cheap", "Main"]);

    const main = rows.find((r) => r.room.id === room.id);
    expect(main?.totalUnits).toBe(4);
    expect(main?.activeUnits).toBe(3);
    expect(main?.approvedUnitCount).toBe(1);
    expect(main?.softHeldUnitCount).toBe(1);
    expect(main?.occupiedUnitCount).toBe(2);

    const cheapRow = rows.find((r) => r.room.id === cheap.id);
    expect(cheapRow?.totalUnits).toBe(0);
    expect(cheapRow?.occupiedUnitCount).toBe(0);
  });

  test("counts a unit once even with both approved and pending bookings", async () => {
    const room = await insertRoom({ name: "Union" });
    const unit = await insertUnit(room.id, "U1");

    await insertBooking(room.id, unit.id, { status: "APPROVED" });
    await insertBooking(room.id, unit.id, { status: "PENDING_SOFT_HOLD" });

    const [row] = await roomsRepository.findRoomsWithStockCounts();
    expect(row?.approvedUnitCount).toBe(1);
    expect(row?.softHeldUnitCount).toBe(1);
    expect(row?.occupiedUnitCount).toBe(1);
  });
});
