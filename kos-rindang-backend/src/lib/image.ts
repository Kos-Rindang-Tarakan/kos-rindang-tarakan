// Pure key builder (uuid injectable for tests). The frontend converts every
// image to WebP before requesting an upload URL, so keys are always .webp.
export function buildRoomImageKey(roomId?: string, uuid: string = crypto.randomUUID()): string {
  return roomId ? `rooms/${roomId}/${uuid}.webp` : `rooms/${uuid}.webp`;
}
