# Accounts API

Express + MongoDB CRUD API for an `accounts` collection.

The API uses the native MongoDB Node.js driver directly, without Mongoose. It includes strict request validation, centralized error handling, timestamp rules, MongoDB indexes, graceful shutdown and integration tests.

## Stack

- Node.js 24 LTS
- TypeScript
- Express 5
- MongoDB native driver
- Zod
- Vitest + Supertest
- mongodb-memory-server

## Structure

```text
src/
  app.ts                  Express app composition
  server.ts               runtime bootstrap and graceful shutdown
  config/                 environment parsing
  db/                     MongoDB connection and indexes
  modules/accounts/       routes, controller, service, repository, schemas
  middleware/             error and 404 handlers
  shared/                 common errors and validation helpers
tests/                    integration tests
```

The account module is split into controller, service and repository layers so HTTP handling, business rules and MongoDB details stay separate.

## Setup

Requirements:

- Node.js 24.16.0 or newer
- npm
- Docker, if using the included MongoDB service

Run locally:

```bash
npm install
cp .env.example .env
docker compose up -d
npm run dev
```

The API starts on `http://localhost:3000`.

Health check:

```bash
curl http://localhost:3000/health
```

## Environment

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=accounts_api
LOG_LEVEL=info
```

## Scripts

```bash
npm run dev
npm run clean
npm run build
npm start
npm test
npm run test:external
npm run typecheck
npm run lint
npm run format
```

## API

Base path:

```text
/api/v1/accounts
```

| Method | Path                   | Description       |
| ------ | ---------------------- | ----------------- |
| POST   | `/api/v1/accounts`     | Create account    |
| GET    | `/api/v1/accounts`     | List accounts     |
| GET    | `/api/v1/accounts/:id` | Get account by ID |
| PATCH  | `/api/v1/accounts/:id` | Update account    |
| DELETE | `/api/v1/accounts/:id` | Delete account    |

Single-resource responses use `{ "data": ... }`. List responses use `{ "data": [...], "meta": ... }`. Delete returns `204 No Content`.

### Create

```bash
curl -X POST http://localhost:3000/api/v1/accounts \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Acme Inc",
    "email": "ops@acme.com",
    "phone": "+12025550123",
    "status": "active",
    "companyName": "Acme Inc",
    "notes": "Enterprise customer"
  }'
```

Response:

```json
{
  "data": {
    "id": "665f0f9e3d2a7e0d0f8a1234",
    "name": "Acme Inc",
    "email": "ops@acme.com",
    "phone": "+12025550123",
    "status": "active",
    "companyName": "Acme Inc",
    "notes": "Enterprise customer",
    "createdAt": "2026-06-15T20:20:00.000Z"
  }
}
```

### Read and List

```bash
curl http://localhost:3000/api/v1/accounts/665f0f9e3d2a7e0d0f8a1234
curl "http://localhost:3000/api/v1/accounts?status=active&limit=20&offset=0"
```

Supported list query params:

- `limit`: default `20`, max `100`
- `offset`: default `0`
- `status`: `active`, `inactive`, `pending`, `archived`
- `search`: case-insensitive search by `name` or `email`
- `sortBy`: `createdAt`, `name`, `email`, `status`
- `sortOrder`: `asc`, `desc`

### Update

```bash
curl -X PATCH http://localhost:3000/api/v1/accounts/665f0f9e3d2a7e0d0f8a1234 \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+12025550999",
    "status": "inactive"
  }'
```

### Delete

```bash
curl -X DELETE http://localhost:3000/api/v1/accounts/665f0f9e3d2a7e0d0f8a1234
```

## Account Fields

```ts
type AccountStatus = "active" | "inactive" | "pending" | "archived";

type Account = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: AccountStatus;
  companyName?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};
```

## Timestamp Rules

- `createdAt` is added only on create.
- `updatedAt` is not added on create.
- `updatedAt` is added only on update.
- `createdAt` is never changed on update.
- Client-provided `createdAt`, `updatedAt`, `id` and `_id` are rejected.

The tests verify these rules against stored MongoDB documents, not only HTTP responses.

## Errors

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "path": "email",
        "message": "Invalid email address"
      }
    ]
  }
}
```

Common codes:

- `VALIDATION_ERROR` -> 400
- `INVALID_JSON` -> 400
- `PAYLOAD_TOO_LARGE` -> 413
- `INVALID_OBJECT_ID` -> 400
- `ACCOUNT_NOT_FOUND` -> 404
- `DUPLICATE_EMAIL` -> 409
- `INTERNAL_ERROR` -> 500

Duplicate emails are enforced by a MongoDB unique index and mapped from MongoDB error code `11000` to `409 Conflict`.

## Database

Collection: `accounts`

Indexes created on startup:

- unique `email`
- `status` + `createdAt`
- `createdAt`

## Tests

Default tests are self-contained and use `mongodb-memory-server`:

```bash
npm test
```

The in-memory MongoDB instance chooses a free local port by default. Set `MONGO_MEMORY_SERVER_PORT` only when a fixed port is explicitly needed.

To run the same suite against the MongoDB configured by `MONGODB_URI` and `MONGODB_DB_NAME`:

```bash
MONGODB_DB_NAME=accounts_api_test npm run test:external
```

External test database names must include `test` by default because the suite clears the `accounts` collection between tests.

Quality checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Technical Notes

- `PATCH` uses `findOneAndUpdate` with `returnDocument: "after"`.
- Zod schemas use `.strict()` so unknown fields are rejected.
- Offset pagination is used for the list endpoint.
- Hard delete is used for this CRUD task.
- The server closes the HTTP server and MongoDB client on `SIGINT` / `SIGTERM`.
