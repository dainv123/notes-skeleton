export function logToolCall(entry: {
  tool: string;
  ok: boolean;
  ms: number;
  userId?: string;
}) {
  // Structured one-liner; avoid logging note body / PII.
  console.info(
    JSON.stringify({
      scope: "ai-tool",
      tool: entry.tool,
      ok: entry.ok,
      ms: entry.ms,
      userId: entry.userId ? `${entry.userId.slice(0, 8)}…` : undefined,
    }),
  );
}
