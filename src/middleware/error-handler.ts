import type { ErrorRequestHandler } from "express";

import { appErrors, isAppError } from "../shared/errors.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (isJsonParseError(error)) {
    const invalidJsonError = appErrors.invalidJson();
    res.status(invalidJsonError.statusCode).json({
      error: {
        code: invalidJsonError.code,
        message: invalidJsonError.message
      }
    });
    return;
  }

  if (isPayloadTooLargeError(error)) {
    const payloadTooLargeError = appErrors.payloadTooLarge();
    res.status(payloadTooLargeError.statusCode).json({
      error: {
        code: payloadTooLargeError.code,
        message: payloadTooLargeError.message
      }
    });
    return;
  }

  if (isAppError(error)) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {})
      }
    });
    return;
  }

  console.error(error);

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Unexpected internal error"
    }
  });
};

type HttpParserError = Error & {
  status?: number;
  statusCode?: number;
  type?: string;
};

function isJsonParseError(error: unknown): error is HttpParserError {
  return (
    error instanceof SyntaxError &&
    isHttpParserError(error) &&
    error.status === 400 &&
    error.type === "entity.parse.failed"
  );
}

function isPayloadTooLargeError(error: unknown): error is HttpParserError {
  return isHttpParserError(error) && error.status === 413 && error.type === "entity.too.large";
}

function isHttpParserError(error: unknown): error is HttpParserError {
  return (
    error instanceof Error &&
    "status" in error &&
    "type" in error &&
    typeof error.status === "number" &&
    typeof error.type === "string"
  );
}
