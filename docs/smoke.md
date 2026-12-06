# Smoke + Playwright suite

Use after `npm run db:seed`. Playwright starts its own `npm run dev` webServer unless one is already running (`reuseExistingServer` locally).

## Demo user

| Field | Value |
| --- | --- |
| Email | `demo@example.com` |
| Password | `demo123` |

Seeded by `npm run db:seed` (plain stub password — learning only).

## Commands

```bash
# Full suite (E2E + API)
npm run test:e2e

# @smoke subset only
npm run test:e2e:smoke

# Interactive UI mode
npm run test:e2e:ui

# Last HTML report
npx playwright show-report
```

Requires Chromium once: `npx playwright install chromium`.

Stability check (local): full suite passed **3 consecutive runs** on 2026-12-06 (Chromium, 2 workers, SQLite) with 0 flakes.

## Automated coverage (inventory)

### E2E (`e2e/*.spec.ts`)

1. Home brand + login CTA (`smoke.spec.ts`)
2. Login success → `/notes` (`auth.spec.ts`)
3. Login fail → 401 + error message (`auth.spec.ts`)
4. Logout → `/login` + protected redirect (`auth.spec.ts`)
5. Notes list shows seeded Welcome note (`notes.spec.ts`)
6. Create note (UI + POST 201 body) (`notes.spec.ts`)
7. Edit note (UI + PATCH body) (`notes.spec.ts`)
8. Delete note (UI + DELETE `{ ok: true }`) (`notes.spec.ts`)

### API (`e2e/api/*.spec.ts`)

1. Login 200 + session cookie
2. Login bad password → 401
3. Logout clears session (subsequent notes → 401)
4. `GET/POST /api/notes` without cookie → 401 `UNAUTHORIZED`
5. `GET /api/notes/:id` without cookie → 401
6. Authenticated `GET /api/notes` includes Welcome note
7. Authenticated `POST` → 201 + note body
8. Empty title → 400 `VALIDATION_ERROR`
9. GET / PATCH / DELETE round-trip + 404 after delete

See [`docs/test-strategy.md`](./test-strategy.md) for E2E vs API scope and anti-flake rules.

## Manual happy path (optional)

1. Open `/` — see notes-skeleton home.
2. Login as demo user.
3. Land on `/notes` — seeded “Welcome note” visible.
4. Create → edit → delete a note.
5. Logout; `/notes` redirects to `/login`.
6. `GET /api/notes` without cookie → `401` `{ code: "UNAUTHORIZED" }`.
