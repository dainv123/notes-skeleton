import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Plan C · shared skeleton
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">notes-skeleton</h1>
        <p className="max-w-xl text-zinc-600">
          Next.js App Router foundation for anh (full-stack) and vợ (Playwright /
          API tests). Auth is a demo stub; one Notes resource has full CRUD.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        {user ? (
          <Link
            href="/notes"
            className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700"
          >
            Open notes
          </Link>
        ) : (
          <Link
            href="/login"
            className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700"
          >
            Login with demo user
          </Link>
        )}
        <Link
          href="/docs-info"
          className="rounded-md border border-zinc-300 px-4 py-2 text-zinc-700 hover:bg-white"
        >
          Architecture docs in repo
        </Link>
      </div>

      <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-600">
        <li>Demo login: demo@example.com / demo123</li>
        <li>Protected routes: /notes/*, /api/notes/*, /api/ai/*</li>
        <li>AI assist panel: summarize / tags / draft note (needs OPENAI_API_KEY)</li>
        <li>Local DB: Prisma + SQLite (swap path to Neon documented in README)</li>
      </ul>
    </div>
  );
}
