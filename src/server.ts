import type { Server } from "node:http";

import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { ensureAccountIndexes } from "./db/indexes.js";
import { closeMongoConnection, connectToMongo } from "./db/mongo.js";
import { AccountRepository } from "./modules/accounts/account.repository.js";
import { AccountService } from "./modules/accounts/account.service.js";
import type { AccountRecord } from "./modules/accounts/account.types.js";

const connection = await connectToMongo(env.mongoUri, env.mongoDbName);
await ensureAccountIndexes(connection.db);

const accountCollection = connection.db.collection<AccountRecord>("accounts");
const accountRepository = new AccountRepository(accountCollection);
const accountService = new AccountService(accountRepository);
const app = createApp({ accountService });

const server = app.listen(env.port, () => {
  console.log(`Accounts API listening on port ${env.port}`);
});

async function shutdown(signal: NodeJS.Signals, serverToClose: Server): Promise<void> {
  console.log(`Received ${signal}. Shutting down...`);

  const forceExitTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  try {
    await new Promise<void>((resolve, reject) => {
      serverToClose.close((error) => {
        if (error !== undefined) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await closeMongoConnection(connection.client);
    clearTimeout(forceExitTimer);
    process.exit(0);
  } catch (error) {
    clearTimeout(forceExitTimer);
    console.error(error);
    process.exit(1);
  }
}

process.on("SIGINT", () => {
  void shutdown("SIGINT", server);
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM", server);
});
