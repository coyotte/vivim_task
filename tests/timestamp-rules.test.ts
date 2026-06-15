import { ObjectId } from "mongodb";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  accountPayload,
  cleanupTestAppContext,
  clearAccounts,
  createTestAppContext,
  requireTestAppContext,
  type TestAppContext
} from "./helpers/test-app.js";

describe("account timestamp rules", () => {
  let context: TestAppContext | undefined;

  beforeAll(async () => {
    context = await createTestAppContext();
  });

  afterEach(async () => {
    if (context === undefined) {
      return;
    }

    await clearAccounts(context);
  });

  afterAll(async () => {
    await cleanupTestAppContext(context);
  });

  it("adds createdAt but not updatedAt when an account is created", async () => {
    const ctx = requireTestAppContext(context);

    const response = await request(ctx.app)
      .post("/api/v1/accounts")
      .send(accountPayload())
      .expect(201);

    const createdId = response.body.data.id as string;
    const stored = await ctx.accounts.findOne({ _id: new ObjectId(createdId) });

    expect(stored).not.toBeNull();
    expect(stored?.createdAt).toBeInstanceOf(Date);
    expect(stored?.updatedAt).toBeUndefined();
    expect(response.body.data.createdAt).toEqual(expect.any(String));
    expect(response.body.data.updatedAt).toBeUndefined();
  });

  it("adds updatedAt on PATCH without changing createdAt", async () => {
    const ctx = requireTestAppContext(context);

    const createResponse = await request(ctx.app)
      .post("/api/v1/accounts")
      .send(accountPayload())
      .expect(201);

    const createdId = createResponse.body.data.id as string;
    const original = await ctx.accounts.findOne({ _id: new ObjectId(createdId) });

    expect(original).not.toBeNull();

    await request(ctx.app)
      .patch(`/api/v1/accounts/${createdId}`)
      .send({ phone: "+12025550999" })
      .expect(200);

    const updated = await ctx.accounts.findOne({ _id: new ObjectId(createdId) });

    expect(updated).not.toBeNull();
    expect(updated?.createdAt.getTime()).toBe(original?.createdAt.getTime());
    expect(updated?.updatedAt).toBeInstanceOf(Date);
    expect(updated?.updatedAt?.getTime()).toBeGreaterThanOrEqual(
      original?.createdAt.getTime() ?? 0
    );
  });

  it("rejects client-provided timestamp fields during update", async () => {
    const ctx = requireTestAppContext(context);

    const createResponse = await request(ctx.app)
      .post("/api/v1/accounts")
      .send(accountPayload())
      .expect(201);

    const createdId = createResponse.body.data.id as string;

    await request(ctx.app)
      .patch(`/api/v1/accounts/${createdId}`)
      .send({
        updatedAt: new Date().toISOString()
      })
      .expect(400)
      .expect((response) => {
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
      });
  });
});
