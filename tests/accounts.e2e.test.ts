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

describe("accounts API", () => {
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

  it("creates, reads, lists and deletes accounts", async () => {
    const ctx = requireTestAppContext(context);

    const createResponse = await request(ctx.app)
      .post("/api/v1/accounts")
      .send(accountPayload())
      .expect(201);

    const createdId = createResponse.body.data.id as string;

    await request(ctx.app)
      .get(`/api/v1/accounts/${createdId}`)
      .expect(200)
      .expect((response) => {
        expect(response.body.data).toMatchObject({
          id: createdId,
          name: "Acme Inc",
          email: "ops@acme.com",
          status: "active"
        });
      });

    await request(ctx.app)
      .post("/api/v1/accounts")
      .send(
        accountPayload({
          name: "Beta LLC",
          email: "team@beta.example",
          status: "inactive"
        })
      )
      .expect(201);

    await request(ctx.app)
      .get("/api/v1/accounts")
      .query({ status: "active", limit: 10, offset: 0 })
      .expect(200)
      .expect((response) => {
        expect(response.body.data).toHaveLength(1);
        expect(response.body.meta).toEqual({
          limit: 10,
          offset: 0,
          total: 1
        });
      });

    await request(ctx.app).delete(`/api/v1/accounts/${createdId}`).expect(204);

    const deleted = await ctx.accounts.findOne({ _id: new ObjectId(createdId) });
    expect(deleted).toBeNull();
  });

  it("updates an account with PATCH and returns the latest document", async () => {
    const ctx = requireTestAppContext(context);

    const createResponse = await request(ctx.app)
      .post("/api/v1/accounts")
      .send(accountPayload())
      .expect(201);

    const createdId = createResponse.body.data.id as string;

    await request(ctx.app)
      .patch(`/api/v1/accounts/${createdId}`)
      .send({
        phone: "+12025550999",
        status: "inactive"
      })
      .expect(200)
      .expect((response) => {
        expect(response.body.data).toMatchObject({
          id: createdId,
          phone: "+12025550999",
          status: "inactive"
        });
        expect(response.body.data.updatedAt).toEqual(expect.any(String));
      });
  });

  it("returns validation errors for invalid payloads and ids", async () => {
    const ctx = requireTestAppContext(context);

    await request(ctx.app)
      .post("/api/v1/accounts")
      .send({
        name: "Invalid Account",
        email: "not-an-email"
      })
      .expect(400)
      .expect((response) => {
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
      });

    await request(ctx.app)
      .get("/api/v1/accounts/not-an-object-id")
      .expect(400)
      .expect((response) => {
        expect(response.body.error.code).toBe("INVALID_OBJECT_ID");
      });
  });

  it("returns 400 for malformed JSON request bodies", async () => {
    const ctx = requireTestAppContext(context);

    await request(ctx.app)
      .post("/api/v1/accounts")
      .set("Content-Type", "application/json")
      .send("{ invalid json")
      .expect(400)
      .expect((response) => {
        expect(response.body.error.code).toBe("INVALID_JSON");
      });
  });

  it("returns 404 for missing accounts", async () => {
    const ctx = requireTestAppContext(context);

    await request(ctx.app)
      .get(`/api/v1/accounts/${new ObjectId().toHexString()}`)
      .expect(404)
      .expect((response) => {
        expect(response.body.error.code).toBe("ACCOUNT_NOT_FOUND");
      });
  });

  it("maps duplicate email writes to 409", async () => {
    const ctx = requireTestAppContext(context);

    await request(ctx.app).post("/api/v1/accounts").send(accountPayload()).expect(201);

    await request(ctx.app)
      .post("/api/v1/accounts")
      .send(accountPayload({ name: "Duplicate Acme" }))
      .expect(409)
      .expect((response) => {
        expect(response.body.error.code).toBe("DUPLICATE_EMAIL");
      });
  });

  it("rejects unknown fields instead of silently stripping them", async () => {
    const ctx = requireTestAppContext(context);

    await request(ctx.app)
      .post("/api/v1/accounts")
      .send({
        ...accountPayload(),
        createdAt: new Date().toISOString()
      })
      .expect(400)
      .expect((response) => {
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
      });
  });
});
