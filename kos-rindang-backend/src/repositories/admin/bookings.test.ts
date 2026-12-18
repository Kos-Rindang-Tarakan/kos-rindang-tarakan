import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { bookings } from "@/db/schema/bookings";
import * as adminBookingsRepository from "@/repositories/admin/bookings";
import { createTestDatabase, truncateAll } from "@/test/db";
import { insertBooking, insertRoom, insertUnit } from "@/test/fixtures";

beforeAll(createTestDatabase);
beforeEach(truncateAll);

describe("updateBookingStatusIfCurrent", () => {
  test("transitions only from the expected status and reports lost races as undefined", async () => {
    const room = await insertRoom();
    const unit = await insertUnit(room.id, "T1");
    const booking = await insertBooking(room.id, unit.id, { status: "PENDING_SOFT_HOLD" });

    const approved = await adminBookingsRepository.updateBookingStatusIfCurrent(db, booking.id, "PENDING_SOFT_HOLD", {
      status: "APPROVED",
      adminNote: "DP verified"
    });
    expect(approved?.status).toBe("APPROVED");
    expect(approved?.adminNote).toBe("DP verified");

    const secondApprove = await adminBookingsRepository.updateBookingStatusIfCurrent(
      db,
      booking.id,
      "PENDING_SOFT_HOLD",
      {
        status: "APPROVED"
      }
    );
    expect(secondApprove).toBeUndefined();

    const [stored] = await db.select().from(bookings).where(eq(bookings.id, booking.id));
    expect(stored?.status).toBe("APPROVED");

    const completed = await adminBookingsRepository.updateBookingStatusIfCurrent(db, booking.id, "APPROVED", {
      status: "COMPLETED"
    });
    expect(completed?.status).toBe("COMPLETED");
  });
});
