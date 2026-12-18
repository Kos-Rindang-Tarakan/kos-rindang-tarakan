import config from "@/config";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

const client = new Bun.S3Client({
  accessKeyId: config.s3.accessKeyId,
  secretAccessKey: config.s3.secretAccessKey,
  region: config.s3.region,
  bucket: config.s3.bucket,
  endpoint: config.s3.endpoint
});

export interface PresignObjectOptions {
  expiresIn?: number;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "HEAD";
  type?: string;
}

type StorageBody = string | Uint8Array | ArrayBuffer | Blob;

function normalizeKey(key: string): string {
  const normalized = key.replace(/^\/+/, "");

  if (!normalized || normalized.split("/").includes("..")) {
    throw new AppError("VALIDATION_ERROR", "Invalid storage object key");
  }

  return normalized;
}

function toStorageError(operation: string, key: string, cause: unknown): AppError {
  logger.error(`Storage ${operation} failed for object key ${key}`, cause);
  return new AppError("STORAGE_UNAVAILABLE", "Storage service is unavailable", { operation, key });
}

export async function putObject(key: string, data: StorageBody, contentType?: string): Promise<number> {
  const normalizedKey = normalizeKey(key);

  try {
    return await client.write(normalizedKey, data, contentType ? { type: contentType } : undefined);
  } catch (cause) {
    throw toStorageError("put", normalizedKey, cause);
  }
}

export async function deleteObject(key: string): Promise<void> {
  const normalizedKey = normalizeKey(key);

  try {
    await client.delete(normalizedKey);
  } catch (cause) {
    throw toStorageError("delete", normalizedKey, cause);
  }
}

export async function objectExists(key: string): Promise<boolean> {
  const normalizedKey = normalizeKey(key);

  try {
    return await client.exists(normalizedKey);
  } catch (cause) {
    throw toStorageError("exists", normalizedKey, cause);
  }
}

export function presignObject(key: string, options: PresignObjectOptions = {}): string {
  const normalizedKey = normalizeKey(key);

  try {
    return client.presign(normalizedKey, {
      expiresIn: options.expiresIn,
      method: options.method,
      type: options.type
    });
  } catch (cause) {
    throw toStorageError("presign", normalizedKey, cause);
  }
}

export function getPublicUrl(key: string): string {
  const encodedKey = normalizeKey(key).split("/").map(encodeURIComponent).join("/");

  return `${config.s3.publicBaseUrl}/${encodedKey}`;
}
