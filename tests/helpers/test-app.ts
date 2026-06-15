import type { Express } from "express";
import { config as loadEnv } from "dotenv";
import { type Collection, type Db, MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";

import { createApp } from "../../src/app.js";
import { ensureAccountIndexes } from "../../src/db/indexes.js";
import { AccountRepository } from "../../src/modules/accounts/account.repository.js";
import { AccountService } from "../../src/modules/accounts/account.service.js";
import type { AccountRecord } from "../../src/modules/accounts/account.types.js";

loadEnv();

export type TestAppContext = {
  app: Express;
  client: MongoClient;
  db: Db;
  mongoServer?: MongoMemoryServer;
  accounts: Collection<AccountRecord>;
};

export async function createTestAppContext(): Promise<TestAppContext> {
  if (process.env.USE_EXTERNAL_MONGODB === "true") {
    const uri = requireEnv("MONGODB_URI");
    const dbName = requireEnv("MONGODB_DB_NAME");
    assertSafeExternalDatabaseName(dbName);

    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: Number(process.env.MONGODB_CONNECT_TIMEOUT_MS ?? 3000),
      connectTimeoutMS: Number(process.env.MONGODB_CONNECT_TIMEOUT_MS ?? 3000)
    });
    await client.connect();

    return createContextFromClient(client, dbName);
  }

  const mongoServer = await MongoMemoryServer.create({
    instance: {
      ip: "127.0.0.1",
      ...optionalPort("MONGO_MEMORY_SERVER_PORT"),
      args: ["--nounixsocket"]
    }
  });

  const client = new MongoClient(mongoServer.getUri());
  await client.connect();

  const dbName = process.env.MONGODB_DB_NAME ?? "accounts_api_test";
  return createContextFromClient(client, dbName, mongoServer);
}

async function createContextFromClient(
  client: MongoClient,
  dbName: string,
  mongoServer?: MongoMemoryServer
): Promise<TestAppContext> {
  const db = client.db(dbName);
  await ensureAccountIndexes(db);

  const accounts = db.collection<AccountRecord>("accounts");
  await accounts.deleteMany({});

  const repository = new AccountRepository(accounts);
  const service = new AccountService(repository);
  const app = createApp({ accountService: service });

  return {
    app,
    client,
    db,
    ...(mongoServer !== undefined ? { mongoServer } : {}),
    accounts
  };
}

export async function cleanupTestAppContext(context: TestAppContext | undefined): Promise<void> {
  if (context === undefined) {
    return;
  }

  await context.client.close();

  if (context.mongoServer !== undefined) {
    await context.mongoServer.stop();
  }
}

export async function clearAccounts(context: TestAppContext): Promise<void> {
  await context.accounts.deleteMany({});
}

export function requireTestAppContext(context: TestAppContext | undefined): TestAppContext {
  if (context === undefined) {
    throw new Error("Test app context was not initialized");
  }

  return context;
}

function requireEnv(name: "MONGODB_URI" | "MONGODB_DB_NAME"): string {
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    throw new Error(`${name} is required when USE_EXTERNAL_MONGODB=true`);
  }

  return value;
}

function optionalPort(name: string): { port?: number } {
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    return {};
  }

  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be an integer between 1 and 65535`);
  }

  return { port };
}

function assertSafeExternalDatabaseName(dbName: string): void {
  if (process.env.ALLOW_NON_TEST_DATABASE === "true") {
    return;
  }

  if (!dbName.toLowerCase().includes("test")) {
    throw new Error(
      "MONGODB_DB_NAME must include 'test' when USE_EXTERNAL_MONGODB=true. " +
        "Set ALLOW_NON_TEST_DATABASE=true only if you explicitly want tests to clear the configured accounts collection."
    );
  }
}

export function accountPayload(overrides: Partial<AccountPayload> = {}): AccountPayload {
  return {
    name: "Acme Inc",
    email: "ops@acme.com",
    phone: "+12025550123",
    status: "active",
    companyName: "Acme Inc",
    notes: "Enterprise customer",
    ...overrides
  };
}

type AccountPayload = {
  name: string;
  email: string;
  phone: string;
  status: "active" | "inactive" | "pending" | "archived";
  companyName: string;
  notes: string;
};
