import { ObjectId } from "mongodb";

import { appErrors } from "../../shared/errors.js";
import type {
  CreateAccountInput,
  ListAccountsQuery,
  UpdateAccountInput
} from "./account.schemas.js";
import type { AccountDto } from "./account.types.js";
import { toAccountDto } from "./account.types.js";
import type { AccountInsert, AccountRepository, AccountUpdate } from "./account.repository.js";

const objectIdPattern = /^[a-f\d]{24}$/i;

export class AccountService {
  constructor(
    private readonly repository: AccountRepository,
    private readonly now: () => Date = () => new Date()
  ) {}

  async create(input: CreateAccountInput): Promise<AccountDto> {
    const document: AccountInsert = {
      name: input.name,
      email: input.email,
      status: input.status,
      createdAt: this.now()
    };

    if (input.phone !== undefined) {
      document.phone = input.phone;
    }

    if (input.companyName !== undefined) {
      document.companyName = input.companyName;
    }

    if (input.notes !== undefined) {
      document.notes = input.notes;
    }

    return toAccountDto(await this.repository.create(document));
  }

  async getById(id: string): Promise<AccountDto> {
    const account = await this.repository.findById(toObjectId(id));

    if (account === null) {
      throw appErrors.accountNotFound();
    }

    return toAccountDto(account);
  }

  async list(query: ListAccountsQuery): Promise<{ data: AccountDto[]; meta: ListMeta }> {
    const result = await this.repository.list(query);

    return {
      data: result.items.map(toAccountDto),
      meta: {
        limit: query.limit,
        offset: query.offset,
        total: result.total
      }
    };
  }

  async updateById(id: string, input: UpdateAccountInput): Promise<AccountDto> {
    if (Object.keys(input).length === 0) {
      throw appErrors.validation([{ message: "At least one field must be provided" }]);
    }

    const update: AccountUpdate = {
      updatedAt: this.now()
    };

    if (input.name !== undefined) {
      update.name = input.name;
    }

    if (input.email !== undefined) {
      update.email = input.email;
    }

    if (input.phone !== undefined) {
      update.phone = input.phone;
    }

    if (input.status !== undefined) {
      update.status = input.status;
    }

    if (input.companyName !== undefined) {
      update.companyName = input.companyName;
    }

    if (input.notes !== undefined) {
      update.notes = input.notes;
    }

    const account = await this.repository.updateById(toObjectId(id), update);

    if (account === null) {
      throw appErrors.accountNotFound();
    }

    return toAccountDto(account);
  }

  async deleteById(id: string): Promise<void> {
    const deleted = await this.repository.deleteById(toObjectId(id));

    if (!deleted) {
      throw appErrors.accountNotFound();
    }
  }
}

type ListMeta = {
  limit: number;
  offset: number;
  total: number;
};

function toObjectId(value: string): ObjectId {
  if (!objectIdPattern.test(value) || !ObjectId.isValid(value)) {
    throw appErrors.invalidObjectId();
  }

  return new ObjectId(value);
}
