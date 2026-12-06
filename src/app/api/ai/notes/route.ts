import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { AuthRequiredError, requireUser } from "@/lib/auth";
import {
  AI_MAX_MESSAGE_CHARS,
  AI_MAX_STEPS,
  AI_MODEL,
  AI_REQUEST_TIMEOUT_MS,
  hasOpenAIKey,
} from "@/lib/ai/config";
import { checkAiRateLimit } from "@/lib/ai/rate-limit";
import { createNotesAiTools } from "@/lib/ai/tools";
import { apiError } from "@/lib/errors";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are an in-app assistant for notes-skeleton.
You only help with: searching notes, summarizing the current note, suggesting/applying tags, and drafting new notes.
Use tools to read/write app data. Never invent note IDs.
Writes (applyTags, createNote) require the user to confirm in the UI before they run — propose clear tags/titles and wait.
Reply in Vietnamese unless the user writes in English.
Keep answers short and product-focused (summary, tag chips, draft), not a generic chatbot.`;

function truncateMessages(messages: UIMessage[]): UIMessage[] {
  return messages.map((message) => {
    if (!("parts" in message) || !Array.isArray(message.parts)) {
      return message;
    }
    return {
      ...message,
      parts: message.parts.map((part) => {
        if (part.type === "text" && typeof part.text === "string") {
          return {
            ...part,
            text: part.text.slice(0, AI_MAX_MESSAGE_CHARS),
          };
        }
        return part;
      }),
    };
  });
}

export async function POST(request: Request) {
  try {
    if (!hasOpenAIKey()) {
      return apiError(
        503,
        "AI_UNAVAILABLE",
        "AI unavailable: set OPENAI_API_KEY on the server (see README).",
      );
    }

    const user = await requireUser();
    const rate = checkAiRateLimit(user.id);
    if (!rate.ok) {
      return apiError(
        429,
        "RATE_LIMITED",
        `Rate limit exceeded. Retry in ${Math.ceil(rate.retryAfterMs / 1000)}s.`,
      );
    }

    let json: unknown;
    try {
      json = await request.json();
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON body");
    }

    const messages = (json as { messages?: UIMessage[] }).messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return apiError(400, "VALIDATION_ERROR", "messages array is required");
    }

    const noteId =
      typeof (json as { noteId?: unknown }).noteId === "string"
        ? (json as { noteId: string }).noteId
        : undefined;

    const truncated = truncateMessages(messages);
    const tools = createNotesAiTools(user.id);

    const abortSignal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS),
    ]);

    const result = streamText({
      model: openai(AI_MODEL),
      system:
        SYSTEM_PROMPT +
        (noteId
          ? `\nCurrent note context id: ${noteId}. Prefer getNote with this id when summarizing or tagging.`
          : "\nNo note is open; help search or draft a new note."),
      messages: await convertToModelMessages(truncated),
      tools,
      activeTools: ["searchNotes", "getNote", "applyTags", "createNote"],
      stopWhen: isStepCount(AI_MAX_STEPS),
      toolApproval: {
        applyTags: "user-approval",
        createNote: "user-approval",
      },
      experimental_toolApprovalSecret: process.env.AUTH_SECRET,
      abortSignal,
      onError({ error }) {
        console.error("[ai/notes]", error);
      },
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
      }),
    });
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return apiError(401, "UNAUTHORIZED", "Authentication required");
    }
    console.error(error);
    return apiError(500, "INTERNAL_ERROR", "AI request failed");
  }
}
