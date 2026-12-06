# Architecture notes (notes-skeleton)

Short foundation notes for Plan C week 1–4 kickoff. Keep English tech terms.

## Decisions

1. **Domain:** Notes — one resource end-to-end so anh (API/UI) and vợ (Playwright) share the same surface.
2. **Auth:** Signed JWT cookie session stub (`notes_session`) with one seeded demo user. Not production-ready; no password hashing, no OAuth.
3. **API style:** Next.js Route Handlers under `/api/*` with Zod validation and unified `{ error, code }` errors.
4. **Persistence:** Prisma + SQLite locally. Ownership via `Note.userId`. Swap to Neon Postgres later without changing handlers much.
5. **Edge gate:** Next.js 16 `proxy.ts` (formerly middleware) redirects guests from `/notes/*` and returns `401` on `/api/notes/*` and `/api/ai/*`.
6. **AI:** Product panel uses Vercel AI SDK `streamText` + Zod tools (`searchNotes`, `getNote`, `applyTags`, `createNote`). Writes require `toolApproval` confirm. Missing `OPENAI_API_KEY` → graceful 503.

## Request flow — GET /api/notes

```mermaid
sequenceDiagram
  participant Browser
  participant Proxy as proxy.ts
  participant RH as Route Handler GET /api/notes
  participant Auth as getCurrentUser / JWT cookie
  participant DB as Prisma SQLite

  Browser->>Proxy: GET /api/notes (Cookie: notes_session)
  alt missing/invalid session
    Proxy-->>Browser: 401 { error, code: UNAUTHORIZED }
  else session present
    Proxy->>RH: next()
    RH->>Auth: requireUser()
    Auth-->>RH: SessionUser
    RH->>DB: findMany where userId
    DB-->>RH: notes[]
    RH-->>Browser: 200 { notes }
  end
```

## Request flow — POST /api/notes

```mermaid
sequenceDiagram
  participant Browser
  participant Proxy as proxy.ts
  participant RH as Route Handler POST /api/notes
  participant Zod as createNoteSchema
  participant DB as Prisma SQLite

  Browser->>Proxy: POST /api/notes + JSON body + session cookie
  alt unauthenticated
    Proxy-->>Browser: 401 UNAUTHORIZED
  else authenticated
    Proxy->>RH: next()
    RH->>Zod: safeParse(body)
    alt invalid
      RH-->>Browser: 400 VALIDATION_ERROR
    else valid
      RH->>DB: create Note(userId, title, body)
      DB-->>RH: note
      RH-->>Browser: 201 { note }
    end
  end
```

## Error table (status → UI)

| Status | Code | UI behavior |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Redirect to `/login` (pages) or show login error (API) |
| 400 | VALIDATION_ERROR | Inline form error from `error` field |
| 404 | NOT_FOUND | Note detail `not-found` UI |
| 429 | RATE_LIMITED | AI panel shows rate-limit error |
| 503 | AI_UNAVAILABLE | AI panel unavailable banner (no key / provider down) |
| 500 | INTERNAL_ERROR | Generic failure message; no stack leak |

## Auth decision (session cookie)

Chose a **signed JWT httpOnly cookie** over client-stored JWT so Server Components and Route Handlers share one `getCurrentUser()` path, and CSRF risk stays lower for same-site form/fetch (`SameSite=Lax`). Demo credentials stay in DB seed for fast local login.
