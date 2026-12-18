export const ERROR_CODES = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  REVIEW_NOT_ELIGIBLE: 403,
  RESOURCE_NOT_FOUND: 404,
  ROOM_NOT_FOUND: 404,
  ADDON_NOT_FOUND: 404,
  BOOKING_NOT_FOUND: 404,
  UNIT_NOT_FOUND: 404,
  TICKET_NOT_FOUND: 404,
  ROOM_OUT_OF_STOCK: 409,
  BOOKING_ALREADY_PROCESSED: 409,
  INVALID_STATUS_TRANSITION: 409,
  REVIEW_ALREADY_SUBMITTED: 409,
  ROOM_NAME_ALREADY_EXISTS: 409,
  ROOM_IN_USE: 409,
  UNIT_IN_USE: 409,
  UNIT_CODE_ALREADY_EXISTS: 409,
  ADDON_NAME_ALREADY_EXISTS: 409,
  ADDON_IN_USE: 409,
  TICKET_ALREADY_RESOLVED: 409,
  RATE_LIMIT_EXCEEDED: 429,
  INTERNAL_SERVER_ERROR: 500,
  DS_SERVICE_UNAVAILABLE: 502,
  SERVICE_UNAVAILABLE: 503,
  STORAGE_UNAVAILABLE: 503
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_CODES[code];
    this.details = details;
  }
}
