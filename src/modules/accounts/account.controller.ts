import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/async-handler.js";
import type { ValidatedRequestLocals } from "../../shared/request-validation.js";
import type {
  AccountIdParams,
  CreateAccountInput,
  ListAccountsQuery,
  UpdateAccountInput
} from "./account.schemas.js";
import type { AccountService } from "./account.service.js";

export class AccountController {
  constructor(private readonly service: AccountService) {}

  create = asyncHandler(async (_req: Request, res: Response<unknown, ValidatedRequestLocals>) => {
    const account = await this.service.create(validatedBody<CreateAccountInput>(res));
    res.status(201).json({ data: account });
  });

  getById = asyncHandler(async (_req: Request, res: Response<unknown, ValidatedRequestLocals>) => {
    const params = validatedParams<AccountIdParams>(res);
    const account = await this.service.getById(params.id);
    res.status(200).json({ data: account });
  });

  list = asyncHandler(async (_req: Request, res: Response<unknown, ValidatedRequestLocals>) => {
    const result = await this.service.list(validatedQuery<ListAccountsQuery>(res));
    res.status(200).json(result);
  });

  updateById = asyncHandler(
    async (_req: Request, res: Response<unknown, ValidatedRequestLocals>) => {
      const params = validatedParams<AccountIdParams>(res);
      const account = await this.service.updateById(
        params.id,
        validatedBody<UpdateAccountInput>(res)
      );
      res.status(200).json({ data: account });
    }
  );

  deleteById = asyncHandler(
    async (_req: Request, res: Response<unknown, ValidatedRequestLocals>) => {
      const params = validatedParams<AccountIdParams>(res);
      await this.service.deleteById(params.id);
      res.status(204).send();
    }
  );
}

function validatedBody<T>(res: Response<unknown, ValidatedRequestLocals>): T {
  return res.locals.validated?.body as T;
}

function validatedParams<T>(res: Response<unknown, ValidatedRequestLocals>): T {
  return res.locals.validated?.params as T;
}

function validatedQuery<T>(res: Response<unknown, ValidatedRequestLocals>): T {
  return res.locals.validated?.query as T;
}
