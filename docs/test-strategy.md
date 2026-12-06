# Test strategy — notes-skeleton

Scope for Plan C wife track (`vo-playwright-api`): stable local E2E + API contract coverage on this shared app.

## What we test

| Layer | Owns | Examples |
| --- | --- | --- |
| **E2E (UI journey)** | Critical user paths | Login / logout, notes list, create, edit, delete |
| **API (Route Handlers)** | Status + JSON shape / auth gate | `401` without cookie, CRUD `2xx` bodies, validation `400` |
| **Combined** | UI action + network assert | Create/edit/delete wait for Route Handler response |

## What we do not test here

- Visual regression / pixel diffs
- Load / performance
- Production auth hardening (hashing, OAuth) — auth is a stub
- Cross-browser matrix (Chromium only for now; CI matrix is `vo-ci`)

## Anti-flake rules

1. **Await meaning, not time** — use `waitForURL`, `waitForResponse`, `toBeVisible`; no fixed `waitForTimeout`.
2. **Own your data** — CRUD tests create notes with `uniqueTitle(...)`; do not delete the seeded Welcome note.
3. **Seeded demo user** — `demo@example.com` / `demo123` from `npm run db:seed` (documented; not a real secret).
4. **Prefer role / label / placeholder** — CSS/XPath only when the control has no accessible name yet.
5. **Low workers on SQLite** — Playwright config caps workers so parallel writes do not fight the file DB.
6. **Trace on retry** — open `npx playwright show-trace` / HTML report after a failure.

## Tags

- `@smoke` — critical path subset (auth + notes journeys + core API). Run with:

```bash
npm run test:e2e:smoke
```

## Dependencies

- Node LTS, `npm install`, `npx playwright install chromium`
- `.env` + `.env.local` from `.env.example`
- `npx prisma migrate deploy` (or `db:migrate`) + `npm run db:seed` before first run
