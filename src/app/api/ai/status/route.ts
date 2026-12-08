import { AuthRequiredError, requireUser } from "@/lib/auth";
import { hasOpenAIKey, AI_MODEL } from "@/lib/ai/config";
import { ALLOWED_AI_TOOLS } from "@/lib/ai/tools";
import { apiError } from "@/lib/errors";

export async function GET() {
  try {
    await requireUser();
    const available = hasOpenAIKey();
    return Response.json({
      available,
      model: available ? AI_MODEL : null,
      tools: [...ALLOWED_AI_TOOLS],
      message: available
        ? "AI assistant ready"
        : "OPENAI_API_KEY is not set — AI actions are unavailable (CI-safe).",
    });
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return apiError(401, "UNAUTHORIZED", "Authentication required");
    }
    console.error(error);
    return apiError(500, "INTERNAL_ERROR", "Failed to read AI status");
  }
}
