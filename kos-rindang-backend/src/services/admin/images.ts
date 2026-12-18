import { AppError } from "@/lib/errors";
import { buildRoomImageKey } from "@/lib/image";
import { presignObject } from "@/lib/storage";
import * as roomsRepository from "@/repositories/rooms";
import type { PresignRoomImageInput } from "@/schemas/images";

export const UPLOAD_URL_EXPIRES_IN_SECONDS = 15 * 60;

// The frontend converts every image to WebP before requesting an upload
// URL, so the server only ever mints .webp keys with this content type.
const ROOM_IMAGE_CONTENT_TYPE = "image/webp";

export interface PresignedRoomImage {
  key: string;
  upload_url: string;
  expires_in: number;
}

export async function presignRoomImage(input: PresignRoomImageInput): Promise<PresignedRoomImage> {
  if (input.room_id) {
    const room = await roomsRepository.findRoomById(input.room_id);

    if (!room) {
      throw new AppError("ROOM_NOT_FOUND", "Data tipe kamar tidak ditemukan");
    }
  }

  const key = buildRoomImageKey(input.room_id);

  return {
    key,
    upload_url: presignObject(key, {
      method: "PUT",
      type: ROOM_IMAGE_CONTENT_TYPE,
      expiresIn: UPLOAD_URL_EXPIRES_IN_SECONDS
    }),
    expires_in: UPLOAD_URL_EXPIRES_IN_SECONDS
  };
}
