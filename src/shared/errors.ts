export type ErrorDetail = {
  path?: string;
  message: string;
};

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_JSON"
  | "PAYLOAD_TOO_LARGE"
  | "INVALID_OBJECT_ID"
  | "ACCOUNT_NOT_FOUND"
  | "DUPLICATE_EMAIL"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: ErrorDetail[];

  constructor(statusCode: number, code: ErrorCode, message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;

    if (details !== undefined) {
      this.details = details;
    }

    Error.captureStackTrace?.(this, AppError);
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export const appErrors = {
  validation(details: ErrorDetail[]): AppError {
    return new AppError(400, "VALIDATION_ERROR", "Request validation failed", details);
  },

  invalidJson(): AppError {
    return new AppError(400, "INVALID_JSON", "Request body contains invalid JSON");
  },

  payloadTooLarge(): AppError {
    return new AppError(413, "PAYLOAD_TOO_LARGE", "Request body is too large");
  },

  invalidObjectId(): AppError {
    return new AppError(400, "INVALID_OBJECT_ID", "Invalid account id");
  },

  accountNotFound(): AppError {
    return new AppError(404, "ACCOUNT_NOT_FOUND", "Account not found");
  },

  duplicateEmail(): AppError {
    return new AppError(409, "DUPLICATE_EMAIL", "An account with this email already exists");
  }
};
