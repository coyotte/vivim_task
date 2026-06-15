import express from "express";

import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found.js";
import { createAccountRouter } from "./modules/accounts/account.routes.js";
import type { AccountService } from "./modules/accounts/account.service.js";

export type AppDependencies = {
  accountService: AccountService;
};

export function createApp(dependencies: AppDependencies): express.Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/v1/accounts", createAccountRouter(dependencies.accountService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
