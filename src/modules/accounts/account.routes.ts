import { Router } from "express";

import {
  accountIdParamsSchema,
  createAccountBodySchema,
  listAccountsQuerySchema,
  updateAccountBodySchema
} from "./account.schemas.js";
import { AccountController } from "./account.controller.js";
import type { AccountService } from "./account.service.js";
import { validateBody, validateParams, validateQuery } from "../../shared/request-validation.js";

export function createAccountRouter(service: AccountService): Router {
  const router = Router();
  const controller = new AccountController(service);

  router.post("/", validateBody(createAccountBodySchema), controller.create);
  router.get("/", validateQuery(listAccountsQuerySchema), controller.list);
  router.get("/:id", validateParams(accountIdParamsSchema), controller.getById);
  router.patch(
    "/:id",
    validateParams(accountIdParamsSchema),
    validateBody(updateAccountBodySchema),
    controller.updateById
  );
  router.delete("/:id", validateParams(accountIdParamsSchema), controller.deleteById);

  return router;
}
