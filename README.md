# notes-skeleton

Shared **Upskill Plan C** app skeleton:

- **anh** builds Next.js / Node (auth stub + Notes CRUD)
- **vợ** extends Playwright + API tests on the same repo

Foundation kickoff — not the full 5-week course artifact yet.

## What it does

- Home + demo login (`demo@example.com` / `demo123`)
- Protected Notes list / detail with create, update, delete
- Route Handlers under `/api/auth/*` and `/api/notes/*`
- Prisma + SQLite persistence with ownership (`userId`)
- Docs: request-flow Mermaid in [`docs/architecture.md`](./docs/architecture.md)
- Playwright E2E + API suite on critical auth/notes paths (see [`docs/smoke.md`](./docs/smoke.md))

**Auth is a stub — replace before production.** Passwords are plain text in the seed for learning speed.

## Architecture

```
Browser → proxy.ts (auth gate) → App Router pages / Route Handlers → Prisma → SQLite
```

| Layer | Choice |
| --- | --- |
| Framework | Next.js App Router + TypeScript + ESLint |
| Validation | Zod |
| Auth | Signed JWT httpOnly cookie (`notes_session`) |
| DB | Prisma + SQLite (`prisma/dev.db`) |
| Tests | Playwright (`e2e/` + `e2e/api/`) — E2E critical paths + Route Handler API |

See [`docs/architecture.md`](./docs/architecture.md) for GET/POST notes sequence diagrams and error table.

## How to run locally

```bash
cp .env.example .env
cp .env.example .env.local
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` / `npm start` | Production build + serve |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Seed demo user + welcome note |
| `npm run test:e2e` | Full Playwright suite (starts its own webServer) |
| `npm run test:e2e:smoke` | `@smoke` subset only |
| `npm run test:e2e:ui` | Playwright UI mode |

## Playwright + API tests

Prerequisite: migrate + seed once (demo user `demo@example.com` / `demo123`).

```bash
npx prisma migrate deploy   # or: npm run db:migrate
npm run db:seed
npx playwright install chromium   # first machine only
npm run test:e2e
npx playwright show-report        # HTML report after a run
```

Coverage inventory and anti-flake notes: [`docs/smoke.md`](./docs/smoke.md), [`docs/test-strategy.md`](./docs/test-strategy.md).

## Database — SQLite now, Neon later

Local default:

```env
DATABASE_URL="file:./dev.db"
```

To swap to **Neon Postgres** later:

1. Create a Neon project and copy the pooled connection string.
2. In `prisma/schema.prisma`, change:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

3. Set `DATABASE_URL` (and usually `DIRECT_URL` for migrations) in `.env` / Vercel.
4. Run `npx prisma migrate dev` (or `deploy` in CI/prod).
5. Keep Route Handlers unchanged — they already go through Prisma.

SQLite file DBs do **not** fit classic Vercel serverless filesystem well; use Neon (or another hosted Postgres) before relying on a durable preview deploy.

## Deploy notes

1. Push a branch / open a PR → connect the repo to Vercel.
2. Set env vars: `AUTH_SECRET` (long random), `DATABASE_URL` (Neon recommended for preview).
3. Build command can stay `prisma generate && next build` (see `package.json` `postinstall` / `build`).
4. Run migrations against Neon (`prisma migrate deploy`) before first preview that needs CRUD.
5. Until Neon is wired, local `npm run dev` is the reliable demo path.

## AI surface (stub)

Reserved for later Plan C work (`anh-llm-apps`):

- Chat / tool-calling entry points will hang off this skeleton
- Prefer server-only secrets; never expose model keys to the client
- Reuse Notes ownership patterns for any user-scoped AI artifacts

_No LLM code in this PR._

## Limitations (known)

- Auth stub (no hashing, no email verify, no OAuth)
- Single demo user seed
- No rate limiting / CSRF token beyond SameSite cookie
- Playwright is Chromium-only for now (CI matrix comes later)

## License

Private learning repo unless otherwise noted.
