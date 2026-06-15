import type { RequestHandler, Response } from "express";
import type { ZodError, ZodTypeAny } from "zod";

import { appErrors, type ErrorDetail } from "./errors.js";

export type RequestPart = "body" | "params" | "query";
export type ValidatedRequestLocals = {
  validated?: Partial<Record<RequestPart, unknown>>;
};

function toErrorDetails(error: ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message
  }));
}

function validateRequestPart(part: RequestPart, schema: ZodTypeAny): RequestHandler {
  return (req, res: Response<unknown, ValidatedRequestLocals>, next) => {
    const result = schema.safeParse(req[part]);

    if (!result.success) {
      next(appErrors.validation(toErrorDetails(result.error)));
      return;
    }

    res.locals.validated = {
      ...res.locals.validated,
      [part]: result.data
    };
    next();
  };
}

export function validateBody(schema: ZodTypeAny): RequestHandler {
  return validateRequestPart("body", schema);
}

export function validateParams(schema: ZodTypeAny): RequestHandler {
  return validateRequestPart("params", schema);
}

export function validateQuery(schema: ZodTypeAny): RequestHandler {
  return validateRequestPart("query", schema);
}
