import { NextResponse } from "next/server";
import {
  authenticateDemoUser,
  createSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth";
import { apiError } from "@/lib/errors";
import { loginSchema } from "@/lib/validations";

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Invalid JSON body");
  }

  const parsed = loginSchema.safeParse(json);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Invalid login payload", parsed.error.flatten());
  }

  const user = await authenticateDemoUser(
    parsed.data.email,
    parsed.data.password,
  );
  if (!user) {
    return apiError(401, "UNAUTHORIZED", "Invalid email or password");
  }

  const token = await createSessionToken(user);
  const response = NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name },
  });
  response.cookies.set(
    SESSION_COOKIE,
    token,
    sessionCookieOptions(60 * 60 * 24 * 7),
  );
  return response;
}
