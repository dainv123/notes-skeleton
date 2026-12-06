# notes-skeleton

Shared **Upskill Plan C** app skeleton:

- **anh** builds Next.js / Node (auth stub + Notes CRUD + product AI)
- **vợ** extends Playwright + API tests on the same repo

## What it does

- Home + demo login (`demo@example.com` / `demo123`)
- Protected Notes list / detail with create, update, delete + tags
- **AI assist panel** on Notes list/detail: summarize, suggest tags, draft notes via tool-calling
- Route Handlers under `/api/auth/*`, `/api/notes/*`, `/api/ai/*`
- Prisma + SQLite persistence with ownership (`userId`)
- Docs: request-flow Mermaid in [`docs/architecture.md`](./docs/architecture.md)
- Playwright smoke + unit tests for AI tool schemas/executors

**Auth is a stub — replace before production.** Passwords are plain text in the seed for learning speed.

## Architecture

```
Browser → proxy.ts (auth gate) → App Router pages / Route Handlers → Prisma → SQLite
                                         ↘ /api/ai/notes → Vercel AI SDK (streamText + tools)
```

| Layer | Choice |
| --- | --- |
| Framework | Next.js App Router + TypeScript + ESLint |
| Validation | Zod |
| Auth | Signed JWT httpOnly cookie (`notes_session`) |
| DB | Prisma + SQLite (`prisma/dev.db`) |
| AI | Vercel AI SDK (`ai` + `@ai-sdk/openai` + `@ai-sdk/react`) |
| Tests | Playwright (`e2e/`) + `npm run test:unit` |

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

Optional AI:

```bash
# in .env.local (server-only — never NEXT_PUBLIC_)
OPENAI_API_KEY=sk-...
# OPENAI_MODEL=gpt-4o-mini   # optional
```

Without a key the app still runs: CRUD works; the AI panel shows an unavailable state and `/api/ai/notes` returns `503 AI_UNAVAILABLE` (CI-safe).

Useful scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` / `npm start` | Production build + serve |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Seed demo user + welcome note |
| `npm run test:unit` | AI tool schema/executor tests (no OpenAI key) |
| `npm run test:e2e` | Playwright smoke (starts its own webServer) |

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
2. Set env vars: `AUTH_SECRET` (long random), `DATABASE_URL` (Neon recommended for preview), optional `OPENAI_API_KEY`.
3. Build command can stay `prisma generate && next build` (see `package.json` `postinstall` / `build`).
4. Run migrations against Neon (`prisma migrate deploy`) before first preview that needs CRUD.
5. Until Neon is wired, local `npm run dev` is the reliable demo path.

## AI surface

Product-embedded assistant (not a standalone chat playground):

| Piece | Detail |
| --- | --- |
| UI | `NotesAiPanel` on `/notes` and `/notes/[id]` |
| API | `GET /api/ai/status`, `POST /api/ai/notes` (UI message stream) |
| Model | `OPENAI_MODEL` or default `gpt-4o-mini` via `@ai-sdk/openai` |
| Env | `OPENAI_API_KEY` (server-only). Compatible OpenAI-style keys work with the OpenAI provider. |

### Tools (allowlisted)

| Tool | Kind | Notes |
| --- | --- | --- |
| `searchNotes` | read | Query title/body/tags; limit hard-capped at 20 |
| `getNote` | read | Ownership-scoped by session `userId` |
| `applyTags` | write | Requires **user confirm** (`toolApproval`) before DB write |
| `createNote` | write | Requires **user confirm** before create |

### Guardrails

- Auth required (`proxy.ts` + `requireUser`) for `/api/ai/*`
- Zod `inputSchema` on every tool; service-layer ownership checks
- Request timeout (~45s) + per-tool timeout (~10s)
- In-memory per-user rate limit
- Message text truncated server-side
- `activeTools` allowlist only — no delete / raw SQL tools
- Writes use AI SDK `toolApproval: user-approval` + `AUTH_SECRET` approval signing
- Structured logs: `{ scope: "ai-tool", tool, ok, ms }` (no note body)

### Failure modes

| Case | Behavior |
| --- | --- |
| Missing `OPENAI_API_KEY` | Panel unavailable copy; `503 AI_UNAVAILABLE` |
| Unauthenticated | `401 UNAUTHORIZED` |
| Rate limited | `429 RATE_LIMITED` |
| User denies write | Tool `output-denied`; no DB change |
| Abort / close panel | Client `stop()` + request `AbortSignal` |

### Manual smoke (AI)

1. Login → `/notes` → see AI panel.
2. Without key → unavailable banner; CRUD still works.
3. With key → **Summarize note** on a detail page → stream text after `getNote`.
4. **Suggest tags** → confirm write → tags appear on the note.
5. List **Draft new note** → confirm → new note created.

## Limitations (known)

- Auth stub (no hashing, no email verify, no OAuth)
- Single demo user seed
- In-memory AI rate limit (not multi-instance)
- Playwright suite is smoke-focused (AI covered for auth + panel presence)

## License

Private learning repo unless otherwise noted.
