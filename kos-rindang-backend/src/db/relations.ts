import { defineRelations } from "drizzle-orm";

import * as addonsSchema from "@/db/schema/addons";
import * as authSchema from "@/db/schema/auth";
import * as bookingsSchema from "@/db/schema/bookings";
import * as chatSchema from "@/db/schema/chat";
import * as reviewsSchema from "@/db/schema/reviews";
import * as roomsSchema from "@/db/schema/rooms";
import * as roomUnitsSchema from "@/db/schema/roomUnits";
import * as ticketsSchema from "@/db/schema/tickets";

export const relations = defineRelations(
  {
    ...authSchema,
    ...addonsSchema,
    ...bookingsSchema,
    ...reviewsSchema,
    ...roomsSchema,
    ...ticketsSchema,
    ...roomUnitsSchema,
    ...chatSchema
  },
  (r) => ({
    user: {
      sessions: r.many.session(),
      accounts: r.many.account()
    },
    session: {
      user: r.one.user({
        from: r.session.userId,
        to: r.user.id
      })
    },
    account: {
      user: r.one.user({
        from: r.account.userId,
        to: r.user.id
      })
    },

    rooms: {
      bookings: r.many.bookings(),
      units: r.many.roomUnits()
    },
    roomUnits: {
      room: r.one.rooms({ from: r.roomUnits.roomId, to: r.rooms.id }),
      bookings: r.many.bookings()
    },
    addons: {
      bookingAddons: r.many.bookingAddons()
    },
    bookings: {
      room: r.one.rooms({
        from: r.bookings.roomId,
        to: r.rooms.id
      }),
      bookingAddons: r.many.bookingAddons(),
      review: r.one.reviews({
        from: r.bookings.id,
        to: r.reviews.bookingId
      }),
      unit: r.one.roomUnits({ from: r.bookings.assignedUnitId, to: r.roomUnits.id })
    },
    bookingAddons: {
      booking: r.one.bookings({
        from: r.bookingAddons.bookingId,
        to: r.bookings.id
      }),
      addon: r.one.addons({
        from: r.bookingAddons.addonId,
        to: r.addons.id
      })
    },
    reviews: {
      booking: r.one.bookings({
        from: r.reviews.bookingId,
        to: r.bookings.id
      })
    },
    chatSessions: {
      messages: r.many.chatMessages()
    },
    chatMessages: {
      session: r.one.chatSessions({
        from: r.chatMessages.sessionId,
        to: r.chatSessions.id
      })
    }
  })
);
