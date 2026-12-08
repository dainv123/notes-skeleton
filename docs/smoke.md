# Smoke checklist (manual + Playwright starter)

Use after `npm run db:seed` and `npm run dev`.

## Happy path

1. Open `/` — see notes-skeleton home.
2. Login as `demo@example.com` / `demo123`.
3. Land on `/notes` — seeded “Welcome note” visible (or empty if wiped).
4. Create a note → detail page opens → edit → save → delete → back to list.

## Unauthorized

1. Logout (or use a private window).
2. Visit `/notes` → redirect to `/login`.
3. `GET /api/notes` without cookie → `401` with `{ code: "UNAUTHORIZED" }`.

## AI panel

1. After login, `/notes` shows the **AI assist** panel.
2. Without `OPENAI_API_KEY` → unavailable banner; create/edit notes still work.
3. With key → Summarize / Suggest tags / Draft new note; confirm before writes.
4. `GET /api/ai/status` without cookie → `401`.

## Playwright

Smoke lives in `e2e/smoke.spec.ts` (login + AI panel presence + AI auth). Unit tool tests: `npm run test:unit`.
