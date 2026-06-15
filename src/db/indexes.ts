import type { Db } from "mongodb";

import type { AccountRecord } from "../modules/accounts/account.types.js";

export async function ensureAccountIndexes(db: Db): Promise<void> {
  await db.collection<AccountRecord>("accounts").createIndexes([
    {
      key: { email: 1 },
      unique: true,
      name: "accounts_email_unique"
    },
    {
      key: { status: 1, createdAt: -1 },
      name: "accounts_status_createdAt"
    },
    {
      key: { createdAt: -1 },
      name: "accounts_createdAt_desc"
    }
  ]);
}
