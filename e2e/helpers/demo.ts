/** Seeded demo user from `prisma/seed.ts` — not a production secret. */
export const DEMO_USER = {
  email: "demo@example.com",
  password: "demo123",
} as const;

export const SESSION_COOKIE = "notes_session";

/** Unique title per test run so parallel/serial CRUD stays isolated. */
export function uniqueTitle(prefix: string): string {
  return `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
