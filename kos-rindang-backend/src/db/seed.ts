import { and, asc, eq, gt, inArray, isNull, or } from "drizzle-orm";

import config from "@/config";
import { db, pool } from "@/db";
import { addons } from "@/db/schema/addons";
import { user } from "@/db/schema/auth";
import { bookings } from "@/db/schema/bookings";
import { rooms } from "@/db/schema/rooms";
import { roomUnits } from "@/db/schema/roomUnits";
import { auth } from "@/lib/auth";
import { getMakassarDateString } from "@/lib/date";
import { logger } from "@/lib/logger";

interface SeedRoom {
  name: string;
  description: string | null;
  monthlyPrice: number;
  totalUnits: number;
  occupiedCount: number;
  facilities: string[];
  thumbnailKey: string | null;
  galleryKeys: string[];
}

interface SeedAddon {
  name: string;
  price: number;
  pricingUnit: "MONTH" | "DAY";
}

const seedRooms: SeedRoom[] = [
  {
    name: "Ekonomi",
    description: null,
    monthlyPrice: 750000,
    totalUnits: 5,
    occupiedCount: 3,
    facilities: [
      "Kipas angin",
      "Spring bed",
      "Lemari",
      "Dapur umum",
      "Kamar mandi umum",
      "Listrik gratis",
      "Air gratis",
      "CCTV 24 jam",
      "Parkiran",
      "Lingkungan asri"
    ],
    thumbnailKey: null,
    galleryKeys: []
  },
  {
    name: "Deluxe",
    description: null,
    monthlyPrice: 1250000,
    totalUnits: 26,
    occupiedCount: 24,
    facilities: [
      "Spring bed",
      "AC",
      "TV",
      "Lemari",
      "Kamar mandi dalam",
      "TV kabel",
      "Air",
      "Gas",
      "WiFi gratis",
      "Listrik token masing-masing",
      "CCTV 24 jam",
      "Parkiran",
      "Lingkungan asri"
    ],
    thumbnailKey: null,
    galleryKeys: []
  },
  {
    name: "Exclusive",
    description: null,
    monthlyPrice: 2000000,
    totalUnits: 15,
    occupiedCount: 13,
    facilities: [
      "Spring bed",
      "Smart TV",
      "AC",
      "Kulkas 2 pintu",
      "Dapur mini dan peralatan",
      "Kamar mandi dalam",
      "WiFi gratis",
      "Air",
      "Gas",
      "Listrik token masing-masing",
      "Lemari",
      "Rak barang",
      "Balkon belakang",
      "CCTV 24 jam",
      "Parkiran",
      "Lingkungan asri"
    ],
    thumbnailKey: null,
    galleryKeys: []
  }
];

const seedAddons: SeedAddon[] = [{ name: "Extra Bed", price: 20000, pricingUnit: "DAY" }];

// Physical units are the source of truth for stock; generate them from the
// seed catalog counts (prefixes are seed-only conventions — admins may
// create units with any code afterwards).
const UNIT_CODE_PREFIX: Record<string, string> = { Ekonomi: "E", Deluxe: "D", Exclusive: "X" };

async function seedAdmin(): Promise<void> {
  const email = config.admin.email.toLowerCase();

  const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);

  if (existing.length > 0) {
    await db.update(user).set({ emailVerified: true }).where(eq(user.email, email));
    logger.info(`Admin ${email} already exists; ensured emailVerified = true`);
    return;
  }

  // signUpEmail hardcodes emailVerified: false and cannot be overridden,
  // so create first, then flip the flag with Drizzle.
  await auth.api.signUpEmail({
    body: {
      email,
      password: config.admin.password,
      name: config.admin.name
    }
  });

  await db.update(user).set({ emailVerified: true }).where(eq(user.email, email));

  logger.info(`Admin ${email} created and marked emailVerified = true`);
}

async function seedCatalog(): Promise<void> {
  await db.transaction(async (tx) => {
    for (const room of seedRooms) {
      const { totalUnits: _generationCount, ...roomValues } = room;
      await tx
        .insert(rooms)
        .values(roomValues)
        .onConflictDoUpdate({
          target: rooms.name,
          set: { monthlyPrice: room.monthlyPrice, facilities: room.facilities, updatedAt: new Date() }
        });
      logger.info(`Seeded room ${room.name}`);
    }

    for (const room of seedRooms) {
      const [seededRoom] = await tx.select({ id: rooms.id }).from(rooms).where(eq(rooms.name, room.name)).limit(1);
      if (!seededRoom) continue;

      const prefix = UNIT_CODE_PREFIX[room.name] ?? "R";
      const expectedCodes = Array.from(
        { length: room.totalUnits },
        (_, i) => `${prefix}${String(i + 1).padStart(2, "0")}`
      );

      // Converge legacy zero-padded codes (D001 -> D01) instead of
      // duplicating units when seeding a pre-existing database.
      const existingUnits = await tx
        .select({ id: roomUnits.id, code: roomUnits.code })
        .from(roomUnits)
        .where(eq(roomUnits.roomId, seededRoom.id));
      const takenCodes = new Set(existingUnits.map((unit) => unit.code));

      for (const unit of existingUnits) {
        const suffix = Number.parseInt(unit.code.replace(/^\D+/, ""), 10);
        if (Number.isNaN(suffix)) continue;

        const desired = `${prefix}${String(suffix).padStart(2, "0")}`;
        if (desired !== unit.code && !takenCodes.has(desired)) {
          await tx.update(roomUnits).set({ code: desired }).where(eq(roomUnits.id, unit.id));
          takenCodes.delete(unit.code);
          takenCodes.add(desired);
        }
      }

      await tx
        .insert(roomUnits)
        .values(expectedCodes.map((code) => ({ roomId: seededRoom.id, code })))
        .onConflictDoNothing();

      logger.info(`Seeded ${expectedCodes.length} units for room ${room.name}`);

      // Backfill legacy bookings that predate unit assignment, sequentially by code.
      const roomUnitRows = await tx
        .select({ id: roomUnits.id, code: roomUnits.code })
        .from(roomUnits)
        .where(eq(roomUnits.roomId, seededRoom.id))
        .orderBy(asc(roomUnits.code));
      const unassigned = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(and(eq(bookings.roomId, seededRoom.id), isNull(bookings.assignedUnitId)))
        .orderBy(asc(bookings.createdAt));

      for (const [index, booking] of unassigned.entries()) {
        const unit = roomUnitRows[index % roomUnitRows.length];
        if (unit) await tx.update(bookings).set({ assignedUnitId: unit.id }).where(eq(bookings.id, booking.id));
      }

      logger.info(`Backfilled ${unassigned.length} bookings for room ${room.name}`);

      // Seed the real-world occupied units (Master_Kamar: Terisi) as clearly
      // synthetic APPROVED bookings so public stock matches the property.
      const occupiedCodes = expectedCodes.slice(0, room.occupiedCount);
      const occupiedUnits = roomUnitRows.filter((unit) => occupiedCodes.includes(unit.code));
      const activeBookings =
        occupiedUnits.length > 0
          ? await tx
              .select({ assignedUnitId: bookings.assignedUnitId })
              .from(bookings)
              .where(
                and(
                  eq(bookings.roomId, seededRoom.id),
                  inArray(
                    bookings.assignedUnitId,
                    occupiedUnits.map((unit) => unit.id)
                  ),
                  or(
                    eq(bookings.status, "APPROVED"),
                    and(eq(bookings.status, "PENDING_SOFT_HOLD"), gt(bookings.softHoldExpiresAt, new Date()))
                  )
                )
              )
          : [];

      const busyUnitIds = new Set(activeBookings.map((booking) => booking.assignedUnitId).filter(Boolean));

      const seedBookings = occupiedUnits
        .filter((unit) => !busyUnitIds.has(unit.id))
        .map((unit, index) => {
          const createdAt = new Date(Date.UTC(2026, 0, 5) + index * 7 * 24 * 60 * 60 * 1000);
          const checkIn = new Date(createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);

          return {
            bookingCode: `KRT-${getMakassarDateString(createdAt).replaceAll("-", "")}-${unit.code}${"0".repeat(Math.max(0, 6 - unit.code.length))}`,
            status: "APPROVED" as const,
            customerName: `Penghuni ${unit.code}`,
            customerPhone: "6281234567890",
            occupation: "Pekerja",
            roomId: seededRoom.id,
            assignedUnitId: unit.id,
            checkInDate: getMakassarDateString(checkIn),
            durationMonths: 12,
            totalEstimatedCost: room.monthlyPrice * 12,
            softHoldExpiresAt: new Date("2026-01-16T00:00:00.000Z"),
            createdAt
          };
        });

      if (seedBookings.length > 0) {
        await tx.insert(bookings).values(seedBookings).onConflictDoNothing({ target: bookings.bookingCode });
      }

      logger.info(`Seeded ${seedBookings.length} occupied bookings for room ${room.name}`);
    }

    for (const addon of seedAddons) {
      await tx
        .insert(addons)
        .values(addon)
        .onConflictDoUpdate({
          target: addons.name,
          set: {
            price: addon.price,
            pricingUnit: addon.pricingUnit,
            updatedAt: new Date()
          }
        });
      logger.info(`Seeded addon ${addon.name}`);
    }
  });
}

try {
  await seedAdmin();
  await seedCatalog();
} catch (error) {
  logger.error("Failed to run seed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
