import { describe, expect, test } from "bun:test";

import { getMakassarDateString } from "@/lib/date";

describe("getMakassarDateString", () => {
  test("keeps the UTC date during WITA daytime", () => {
    // 04:00 UTC = 12:00 WITA, same calendar day
    expect(getMakassarDateString(new Date("2026-12-10T04:00:00Z"))).toBe("2026-12-10");
  });

  test("rolls over to the next day at WITA midnight", () => {
    // 15:59:59 UTC = 23:59:59 WITA Dec 10; one second later is Dec 11 in WITA
    expect(getMakassarDateString(new Date("2026-12-10T15:59:59Z"))).toBe("2026-12-10");
    expect(getMakassarDateString(new Date("2026-12-10T16:00:00Z"))).toBe("2026-12-11");
  });

  test("differs from UTC in the early UTC hours", () => {
    // 17:00 UTC Dec 9 = 01:00 WITA Dec 10 — UTC date would still say Dec 9
    expect(getMakassarDateString(new Date("2026-12-09T17:00:00Z"))).toBe("2026-12-10");
  });

  test("handles year boundary", () => {
    // 16:00 UTC Dec 31 = 00:00 WITA Jan 1 of the next year
    expect(getMakassarDateString(new Date("2026-12-31T16:00:00Z"))).toBe("2027-01-01");
  });

  test("handles leap day rollover", () => {
    // 16:00 UTC Feb 29 (leap year) = 00:00 WITA Mar 1
    expect(getMakassarDateString(new Date("2028-02-29T16:00:00Z"))).toBe("2028-03-01");
  });

  test("defaults to the current date in YYYY-MM-DD format", () => {
    expect(getMakassarDateString()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
