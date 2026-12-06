export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR";

export type ApiErrorBody = {
  error: string;
  code: ErrorCode;
  details?: unknown;
};

export function apiError(
  status: number,
  code: ErrorCode,
  error: string,
  details?: unknown,
): Response {
  const body: ApiErrorBody = { error, code };
  if (details !== undefined) {
    body.details = details;
  }
  return Response.json(body, { status });
}

export function statusForCode(code: ErrorCode): number {
  switch (code) {
    case "UNAUTHORIZED":
      return 401;
    case "FORBIDDEN":
      return 403;
    case "NOT_FOUND":
      return 404;
    case "VALIDATION_ERROR":
      return 400;
    case "INTERNAL_ERROR":
      return 500;
    default: {
      const _exhaustive: never = code;
      return _exhaustive;
    }
  }
}
