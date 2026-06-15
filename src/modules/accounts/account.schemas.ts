import { z } from "zod";

import { ACCOUNT_STATUSES } from "./account.types.js";

const requiredString = (maxLength: number) => z.string().trim().min(1).max(maxLength);
const optionalString = (maxLength: number) => z.string().trim().min(1).max(maxLength).optional();

export const accountStatusSchema = z.enum(ACCOUNT_STATUSES);

export const accountIdParamsSchema = z
  .object({
    id: z.string().min(1)
  })
  .strict();

export const createAccountBodySchema = z
  .object({
    name: requiredString(120),
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((email) => email.toLowerCase()),
    phone: optionalString(40),
    status: accountStatusSchema.default("active"),
    companyName: optionalString(160),
    notes: optionalString(2000)
  })
  .strict();

export const updateAccountBodySchema = z
  .object({
    name: requiredString(120).optional(),
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((email) => email.toLowerCase())
      .optional(),
    phone: optionalString(40),
    status: accountStatusSchema.optional(),
    companyName: optionalString(160),
    notes: optionalString(2000)
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided"
  });

export const listAccountsQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
    status: accountStatusSchema.optional(),
    search: z.string().trim().min(1).max(120).optional(),
    sortBy: z.enum(["createdAt", "name", "email", "status"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc")
  })
  .strict();

export type AccountIdParams = z.infer<typeof accountIdParamsSchema>;
export type CreateAccountInput = z.infer<typeof createAccountBodySchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountBodySchema>;
export type ListAccountsQuery = z.infer<typeof listAccountsQuerySchema>;
