import { describe, expect, test } from "bun:test";

import { buildRoomImageKey } from "@/lib/image";

describe("buildRoomImageKey", () => {
  test("mints a top-level webp key without a room", () => {
    expect(buildRoomImageKey(undefined, "uuid-1")).toBe("rooms/uuid-1.webp");
  });

  test("namespaces under the room when room_id is given", () => {
    expect(buildRoomImageKey("room-42", "uuid-1")).toBe("rooms/room-42/uuid-1.webp");
  });
});
