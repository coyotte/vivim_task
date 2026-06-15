import { type Collection, type Filter, MongoServerError, type ObjectId, type Sort } from "mongodb";

import { appErrors } from "../../shared/errors.js";
import type { AccountDocument, AccountRecord, AccountStatus } from "./account.types.js";

export type AccountInsert = Omit<AccountRecord, "updatedAt">;

export type AccountUpdate = Partial<
  Pick<AccountRecord, "name" | "email" | "phone" | "status" | "companyName" | "notes">
> & {
  updatedAt: Date;
};

export type AccountSortBy = "createdAt" | "name" | "email" | "status";
export type AccountSortOrder = "asc" | "desc";

export type AccountListOptions = {
  limit: number;
  offset: number;
  status?: AccountStatus | undefined;
  search?: string | undefined;
  sortBy: AccountSortBy;
  sortOrder: AccountSortOrder;
};

export type AccountListResult = {
  items: AccountDocument[];
  total: number;
};

export class AccountRepository {
  constructor(private readonly collection: Collection<AccountRecord>) {}

  async create(document: AccountInsert): Promise<AccountDocument> {
    try {
      const result = await this.collection.insertOne(document);

      return {
        _id: result.insertedId,
        ...document
      };
    } catch (error) {
      this.mapMongoError(error);
    }
  }

  async findById(id: ObjectId): Promise<AccountDocument | null> {
    return this.collection.findOne({ _id: id });
  }

  async list(options: AccountListOptions): Promise<AccountListResult> {
    const filter = this.buildListFilter(options);
    const sort = this.buildSort(options.sortBy, options.sortOrder);

    const [items, total] = await Promise.all([
      this.collection.find(filter).sort(sort).skip(options.offset).limit(options.limit).toArray(),
      this.collection.countDocuments(filter)
    ]);

    return { items, total };
  }

  async updateById(id: ObjectId, update: AccountUpdate): Promise<AccountDocument | null> {
    try {
      return await this.collection.findOneAndUpdate(
        { _id: id },
        { $set: update },
        { returnDocument: "after" }
      );
    } catch (error) {
      this.mapMongoError(error);
    }
  }

  async deleteById(id: ObjectId): Promise<boolean> {
    const result = await this.collection.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }

  private buildListFilter(options: AccountListOptions): Filter<AccountRecord> {
    const filter: Filter<AccountRecord> = {};

    if (options.status !== undefined) {
      filter.status = options.status;
    }

    if (options.search !== undefined) {
      const search = new RegExp(escapeRegExp(options.search), "i");
      filter.$or = [{ name: search }, { email: search }];
    }

    return filter;
  }

  private buildSort(sortBy: AccountSortBy, sortOrder: AccountSortOrder): Sort {
    return {
      [sortBy]: sortOrder === "asc" ? 1 : -1
    };
  }

  private mapMongoError(error: unknown): never {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw appErrors.duplicateEmail();
    }

    throw error;
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
