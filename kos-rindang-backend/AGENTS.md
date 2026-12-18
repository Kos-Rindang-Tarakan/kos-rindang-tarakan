# AGENTS.md

Working conventions for AI agents (and humans) in this repository.

## Project

**kos-rindang-backend** — backend for Kos Rindang Tarakan.

- Runtime: **Bun** + TypeScript + **Express 5**
- DB: PostgreSQL via **Drizzle ORM** (`drizzle-orm/node-postgres` + `pg` Pool)
- Auth: **better-auth** (email/password, cookie sessions)
- Entry: `src/index.ts` → app assembly in `src/app.ts`
- All app routes live under **`/api/v1`**; auth under **`/api/v1/auth`**
- API contract: `openapi.yaml` (see "API spec" below)

## Commands

| Task                                 | Command                                         |
| ------------------------------------ | ----------------------------------------------- |
| Install dependencies                 | `bun install`                                   |
| Install / refresh git hooks          | `bun run hooks:install` (auto on `bun install`) |
| Dev server (hot, 127.0.0.1:3001)     | `bun run dev`                                   |
| Build                                | `bun run build`                                 |
| Type check                           | `bun run type:check`                            |
| Lint / auto-fix                      | `bun run lint` / `bun run lint:fix`             |
| Format / verify                      | `bun run fmt` / `bun run fmt:check`             |
| Generate Drizzle migrations          | `bun run db:generate`                           |
| Apply migrations                     | `bun run db:migrate`                            |
| Push schema (dev only, no migration) | `bun run db:push`                               |
| Drizzle Studio                       | `bun run db:studio`                             |
| Seed admin user                      | `bun run db:seed`                               |

- Use **bun**, never npm/yarn/pnpm.
- Drizzle scripts run through `bunx --bun drizzle-kit`.
- `drizzle-kit` loads `.env` with plain dotenv (no `${VAR}` expansion). `DB_URL` in `.env` is a template (`${DB_USER}:${DB_PASSWORD}@...`) and is expanded in `drizzle.config.ts` — keep that expansion when touching it.

## Architecture & layering

```
src/
  routes/        # HTTP wiring only: method, path, middleware, handler
  controllers/   # HTTP translation: req/res + envelope; no rules, no DB
  services/      # business logic; calls repositories; no Express types
  repositories/  # all Drizzle/SQL access; no business rules, no AppError
  schemas/       # Zod request schemas + inferred input types, per resource
  db/            # Drizzle client, schema, relations, seed
  lib/           # config, logger, errors, http, auth, cookies
  middleware/    # validate, globalError, notFound
scripts/         # repo bootstrap tooling (git-hook installer)
```

Hard rules:

- **Routes** never read request data or write responses. No `res.json`, no `req.body`, no DB or repository calls.
- **Controllers** contain **no business logic** — no domain rules, no Drizzle queries, no `@/db` or `@/repositories` imports. They read `req`, call services, map to the envelope, and throw `AppError` on expected failures.
- **Services** own all business logic. They call repositories for data access and never run Drizzle queries. The only allowed `@/db` import is `db` for opening a transaction (`db.transaction`) whose handle is passed to repositories. Services also never import `express`/`Request`/`Response`. Row-to-DTO mapping and domain rules live here, never in repositories.
- **Repositories** own all database access (Drizzle client, SQL, joins, aggregations, transactions). They contain no business rules, throw no `AppError`, and know nothing about HTTP or response envelopes. Return raw rows or narrow aggregates; services interpret them.
- Expected failures are thrown as **`AppError`** (from `@/lib/errors`) and serialized by `globalError` — neither services nor repositories write to `res`.
- One file per resource per layer, named after the noun: `services/rooms.ts` + `repositories/rooms.ts`; `bookings.ts`, `addons.ts`. Nest under a folder if a group grows (e.g. `services/admin/bookings.ts`, `repositories/admin/bookings.ts`).
- Repositories that participate in multi-table writes accept the Drizzle executor (`Database` or a transaction handle) as an argument; the service owns the transaction boundary and passes it down.
- Handlers are **named exports, action-prefixed**: `getHealth`, `listRooms`, `getRoom`, `createBooking`, `approveBooking`.
- If a handler grows past ~30 lines or needs transactions/complex orchestration, the logic belongs in a service, not the controller.
- Express 5 forwards rejected promises to the global error handler: **no `asyncHandler` wrapper**.

### Import style

- **Controllers, services, and repositories are imported as namespaces** across layers:

  ```ts
  // routes/rooms.ts
  import * as roomsController from "@/controllers/rooms";
  ```

  ```ts
  // controllers/rooms.ts
  import * as roomsService from "@/services/rooms";
  ```

  ```ts
  // services/rooms.ts
  import * as roomsRepository from "@/repositories/rooms";
  ```

- Dependencies point one way: **routes → controllers → services → repositories**. A layer must not import the layer above it.

- `lib/` helpers, middleware, and `schemas/` stay **named imports**:

  ```ts
  import { sendOk } from "@/lib/http";
  import { validate } from "@/middleware/validate";
  import { calculateBodySchema, type CalculateInput } from "@/schemas/rooms";
  ```

- **No barrel files** (`index.ts`) inside `controllers/`, `services/`, or `repositories/`.
- `@/*` path alias maps to `./src/*`.

## HTTP conventions

- Base prefix: `/api/v1` (mounted in `src/app.ts` via `src/routes/index.ts`).
- Success envelope: `{ success: true, message, data }`.
- Error envelope: `{ success: false, message, data: { code, details? } }`.
- Always use `sendOk` / `sendError` from `@/lib/http` — never raw `res.json`.
- Error codes come from the **`ERROR_CODES` registry** in `@/lib/errors`; add a new code to the registry instead of using a literal status string.
- Health (`GET /api/v1/health`): `200` when the DB is up, **`503` with `SERVICE_UNAVAILABLE`** when down. The 503 response includes the same payload (DB status + latency) in `data.details`.
- Unknown routes → `404 RESOURCE_NOT_FOUND` via `notFound`; everything else funnels through `globalError`.

### Validation

- Zod v4 schemas live in `src/schemas/<resource>.ts` (e.g. `src/schemas/rooms.ts`) and export both the schemas and their inferred input types (`ListRoomsInput`, `CalculateInput`), imported by routes, controllers, and services.
- Wrapped with `validate({ body, query, params })` from `@/middleware/validate`; validated data replaces the raw `req.*` values.
- Failure → `AppError("VALIDATION_ERROR", ...)` with per-field details.
- Typed handlers where params/body matter: `RequestHandler<{ id: string }>`; use `import type` (tsconfig enforces `verbatimModuleSyntax`).
- Query generics are the exception: `req.query` is always strings on the wire, so a schema type with required coerced numbers (`page`, `limit`) does **not** satisfy `RequestHandler`'s query constraint. Type the handler query as the raw string record and cast — safe because `validate()` replaces `req.query` with the parsed data at runtime:

  ```ts
  export const listBookings: RequestHandler<{}, {}, {}, Record<string, string | string[] | undefined>> = async (
    req,
    res
  ) => {
    const data = await adminBookingsService.listBookings(req.query as unknown as AdminListBookingsInput);
    sendOk(res, "Daftar booking berhasil diambil", data);
  };
  ```

- No `asyncHandler`, no per-controller catch blocks — Express 5 + `globalError` handle rejections.

## Auth (better-auth)

- better-auth is mounted **before** `express.json()`: `app.all("/api/v1/auth/{*any}", toNodeHandler(auth))`; bare `/api/v1/auth` falls through to app routes.
- **Use the native better-auth endpoints only** — no wrappers, no auth controller:
  - `POST /api/v1/auth/sign-in/email` → `{ redirect, token, user }`
  - `GET /api/v1/auth/get-session` → `{ session, user }` (literal `null` at HTTP 200 when unauthenticated)
  - `POST /api/v1/auth/sign-out` → `{ success: true }`
- Public sign-up is disabled (`disabledPaths: ["/sign-up/email"]`); in-process `auth.api.signUpEmail` is still used by the seeder.
- Email/password only. `requireEmailVerification: false`, but the seeded admin is forced to `emailVerified = true`.
- `user.role` is an additional field: `string`, `input: false`, default `"ADMIN"` — it ships in sign-in/get-session payloads but is never client-mutable.
- Session: `expiresIn` 7 days, `updateAge` 1 day, 5-minute JWT `cookieCache`, no refresh cache.
- `trustedOrigins` come from `CORS_ORIGINS`; better-auth always trusts the `baseURL` origin as well.
- Cookie-carrying POSTs (`sign-in`, `sign-out`) require a valid `Origin` header (not `null`); `get-session` (GET) does not.
- Rate limiting is on by default in production.

## Database

- Single client in `src/db/index.ts`: exports `pool`, `db`, and the `Database` type. The health probe (`pingDatabase`, `DatabaseStatus`) lives in `src/repositories/health.ts`.
- Query the database only through `src/repositories/`; controllers and routes never access it. Services may import `db` solely for `db.transaction(...)`, never to run queries directly.
- `pingDatabase` has a 3s timeout (pg Pool would otherwise wait forever) and returns `{ status: "up" | "down", latencyMs, error? }`.
- Schema: `src/db/schema/` — `auth.ts` is **generated by the better-auth CLI; regenerate, don't hand-edit**. App tables live in sibling files.
- Relations: v2 style in `src/db/relations.ts` via `defineRelations`; the better-auth adapter uses `@better-auth/drizzle-adapter/relations-v2` with `advanced.database.joins: true`.
- Migrations: `drizzle/<timestamp>_<name>/{migration.sql,snapshot.json}` — **always generated via `bun run db:generate`, never hand-written, and always committed**.
- Seeder: `bun run db:seed` (`src/db/seed.ts`) is idempotent; admin credentials come from `ADMIN_*` env vars; it ensures `emailVerified = true`.

## Config & env

- All env access goes through the Zod schema in `src/config.ts` (import the frozen `config` singleton).
- Use **`Bun.env`**, never `process.env` (env _values_; `process.uptime`/`process.exit` are fine).
- New variable? Add it to **both** the `declare module "bun"` type block and the `envSchema`, then update `.env` and `.env.example` (`.env` is gitignored).
- `CORS_ORIGINS` is a comma-separated string, split into `config.corsOrigins`.
- Port: `3001`.

## Logging

- App events: **winston** `logger` from `@/lib/logger` (colored in dev, JSON in prod).
- HTTP requests: **morgan** piped into `httpLogStream` (so HTTP logs land in winston).
- No `console.*` in app code (oxlint warns); exceptions are the boot-time env validation failure in `src/config.ts` and the hook-installer message in `scripts/install-hooks.ts`.
- Log internal details server-side; never leak them in production responses (dev-only exposure, like the health-check DB error, belongs in controllers).

## Formatting & style

- **oxfmt**: 120 print width, double quotes, semicolons, no trailing commas, 2-space indent, imports sorted (oxfmt does it; run `bun run fmt`).
- **oxlint** with TypeScript + unicorn + oxc plugins; `correctness` is an error.
- `import type` for type-only imports; prefer `interface` over type aliases (`typescript/consistent-type-definitions`).
- Unused-prefix `_` is allowed for intentionally unused params.
- Comments explain **why**, not what.

## Git hooks

Hooks are versioned in **`.githooks/`** and enabled **repo-locally** by `core.hooksPath=.githooks`. `bun install` does this automatically (via the `prepare` script → `scripts/install-hooks.ts`); `bun run hooks:install` re-applies it.

- **Never set `core.hooksPath` globally.** A relative `.githooks` path resolves per repo, so every cloned repository would execute its own hooks on your machine.
- **`pre-commit`** — auto-formats staged files (`oxfmt --write`), auto-fixes staged JS/TS (`oxlint --fix`), re-stages the fixed files, then runs `bun run type:check` over the whole project.
- **`commit-msg`** — enforces **Conventional Commits** with `commitlint` + `@commitlint/config-conventional`: `type(scope)!: subject`. Allowed types: `build, chore, ci, docs, feat, fix, perf, refactor, revert, style, test`. Merge/revert commits are ignored; header max 100 chars.
- **`pre-push`** — whole-repo gate: `bun run fmt:check`, `bun run lint`, `bun run type:check`.
- Because the auto-fix hooks **re-stage whole files**, partial staging (`git add -p`) is collapsed. When a hook may rewrite a file, stage the whole file.
- Hooks are bash scripts; they run on macOS/Linux and on Windows via Git Bash.
- `--no-verify` is for emergencies only; `pre-push` exists to catch what slipped through.
- Config lives in `.commitlintrc.json`; hook scripts must stay `chmod +x` (mode tracked by git).

## API spec

- `openapi.yaml` is the API contract but is **gitignored** — the user maintains it plus the Bruno collection.
- **Agents can edit `openapi.yaml`.** When behavior changes, describe the endpoint changes for the user to update the spec and Bruno or the use can ask the Agents to update the spec so they can sync it to the Bruno Collection for ease-of-use.

## Testing

- Use **`bun test`** (no test framework installed yet).
- Services are the primary unit-test target: they have no Express dependency and can run against mocked repositories.
- Pure helpers (e.g. pricing) are tested directly, with no DB or network.
- Repositories are thin; test them against a test database when they carry non-trivial SQL (aggregations, joins). Do not mock Drizzle internals.
- Controllers/middleware can be tested with mocked `req`/`res` objects.

## Workflow

- Before any commit: `bun run fmt`, `bun run type:check`, `bun run lint`, `bun run fmt:check` must be clean.
- Commit messages **must** follow Conventional Commits (`type(scope): subject`); the `commit-msg` hook enforces it and `pre-commit` / `pre-push` run the checks automatically. See "Git hooks".
- The agent **supplies commit commands and messages; the user runs the git commands**.
