import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = token ? await verifySessionToken(token) : null;
  const { pathname } = request.nextUrl;

  const isNotesPage = pathname.startsWith("/notes");
  const isNotesApi = pathname.startsWith("/api/notes");
  const isAiApi = pathname.startsWith("/api/ai");

  if ((isNotesPage || isNotesApi || isAiApi) && !user) {
    if (isNotesApi || isAiApi) {
      return NextResponse.json(
        { error: "Authentication required", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/notes/:path*", "/api/notes/:path*", "/api/ai/:path*"],
};
