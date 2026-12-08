"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
} from "ai";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type AiStatus = {
  available: boolean;
  model: string | null;
  tools: string[];
  message: string;
};

type NotesAiPanelProps = {
  noteId?: string;
  noteTitle?: string;
};

function ToolPartView({
  part,
  onApprove,
  onDeny,
}: {
  part: UIMessage["parts"][number];
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
}) {
  if (!part.type.startsWith("tool-")) {
    return null;
  }

  const toolName = part.type.replace(/^tool-/, "");
  const callId = "toolCallId" in part ? part.toolCallId : part.type;
  const state = "state" in part ? part.state : "unknown";

  if (state === "approval-requested" && "approval" in part && part.approval) {
    const approval = part.approval as {
      id: string;
      isAutomatic?: boolean;
      requestReason?: string;
    };
    if (approval.isAutomatic) {
      return (
        <div
          key={callId}
          className="rounded border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-600"
        >
          Auto-checking {toolName}…
        </div>
      );
    }

    const input =
      "input" in part && part.input && typeof part.input === "object"
        ? (part.input as Record<string, unknown>)
        : {};

    return (
      <div
        key={callId}
        className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
      >
        <p className="font-medium">Confirm {toolName}</p>
        {approval.requestReason ? (
          <p className="mt-1 text-xs text-amber-800">{approval.requestReason}</p>
        ) : null}
        <pre className="mt-2 overflow-x-auto rounded bg-white/80 p-2 text-xs text-zinc-700">
          {JSON.stringify(input, null, 2)}
        </pre>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            className="rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-700"
            onClick={() => onApprove(approval.id)}
          >
            Confirm write
          </button>
          <button
            type="button"
            className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
            onClick={() => onDeny(approval.id)}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (state === "output-available" && "output" in part) {
    return (
      <div
        key={callId}
        className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
      >
        <span className="font-medium">{toolName}</span>
        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(part.output, null, 2)}
        </pre>
      </div>
    );
  }

  if (state === "output-denied") {
    return (
      <div
        key={callId}
        className="rounded border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600"
      >
        {toolName} denied — no write performed.
      </div>
    );
  }

  if (state === "output-error" && "errorText" in part) {
    return (
      <div
        key={callId}
        className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
      >
        {toolName} error: {String(part.errorText)}
      </div>
    );
  }

  return (
    <div
      key={callId}
      className="rounded border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-500"
    >
      {toolName}: {String(state)}
    </div>
  );
}

export function NotesAiPanel({ noteId, noteTitle }: NotesAiPanelProps) {
  const router = useRouter();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [input, setInput] = useState("");

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/ai/notes",
        body: noteId ? { noteId } : {},
      }),
    [noteId],
  );

  const { messages, sendMessage, status: chatStatus, error, stop, addToolApprovalResponse } =
    useChat({
      transport,
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    });

  useEffect(() => {
    let cancelled = false;
    async function loadStatus() {
      try {
        const response = await fetch("/api/ai/status");
        const payload = (await response.json().catch(() => null)) as
          | AiStatus
          | { error?: string }
          | null;
        if (!response.ok) {
          if (!cancelled) {
            setStatusError(
              (payload && "error" in payload && payload.error) ||
                "Failed to load AI status",
            );
          }
          return;
        }
        if (!cancelled) {
          setStatus(payload as AiStatus);
        }
      } catch {
        if (!cancelled) {
          setStatusError("Failed to load AI status");
        }
      }
    }
    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  useEffect(() => {
    const last = messages.at(-1);
    if (!last || last.role !== "assistant") {
      return;
    }
    const wrote = last.parts.some(
      (part) =>
        (part.type === "tool-applyTags" || part.type === "tool-createNote") &&
        "state" in part &&
        part.state === "output-available",
    );
    if (wrote) {
      router.refresh();
    }
  }, [messages, router]);

  const busy = chatStatus === "submitted" || chatStatus === "streaming";

  function runPrompt(text: string) {
    if (!status?.available || !text.trim() || busy) {
      return;
    }
    void sendMessage({ text: text.trim() });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text) {
      return;
    }
    setInput("");
    runPrompt(text);
  }

  return (
    <section
      aria-label="Notes AI assistant"
      className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-4"
      data-testid="notes-ai-panel"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold text-zinc-900">AI assist</h2>
        <p className="text-xs text-zinc-600">
          Domain helper for summarize / tags / draft notes — tools run
          server-side; writes need confirm.
        </p>
      </div>

      {statusError ? (
        <p className="text-sm text-red-600" data-testid="notes-ai-error">
          {statusError}
        </p>
      ) : null}

      {status && !status.available ? (
        <p
          className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          data-testid="notes-ai-unavailable"
        >
          {status.message} Set <code className="text-xs">OPENAI_API_KEY</code>{" "}
          in <code className="text-xs">.env.local</code> to enable.
        </p>
      ) : null}

      {status?.available ? (
        <p className="text-xs text-zinc-500" data-testid="notes-ai-ready">
          Model: {status.model}. Tools: {status.tools.join(", ")}.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {noteId ? (
          <>
            <button
              type="button"
              disabled={!status?.available || busy}
              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
              onClick={() =>
                runPrompt(
                  `Summarize the current note${noteTitle ? ` "${noteTitle}"` : ""} (id ${noteId}). Use getNote first. Keep it to 3 short bullets.`,
                )
              }
            >
              Summarize note
            </button>
            <button
              type="button"
              disabled={!status?.available || busy}
              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
              onClick={() =>
                runPrompt(
                  `Suggest 3–5 tags for note ${noteId}. Call getNote, then applyTags with mode merge. Wait for my confirmation before writing.`,
                )
              }
            >
              Suggest tags
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!status?.available || busy}
            className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
            onClick={() =>
              runPrompt(
                "Draft a short welcome follow-up note titled 'AI draft' with 2 sentences and tags learning,ai. Use createNote and wait for confirmation.",
              )
            }
          >
            Draft new note
          </button>
        )}
        {busy ? (
          <button
            type="button"
            className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-700 hover:bg-zinc-100"
            onClick={() => stop()}
          >
            Stop
          </button>
        ) : null}
      </div>

      <div
        className="flex max-h-64 flex-col gap-2 overflow-y-auto rounded border border-zinc-200 bg-white p-3"
        data-testid="notes-ai-stream"
      >
        {messages.length === 0 ? (
          <p className="text-xs text-zinc-400">
            {status?.available
              ? "Pick an action or type a request. Streaming replies appear here."
              : "AI stream idle until a key is configured."}
          </p>
        ) : null}
        {messages.map((message) => (
          <div key={message.id} className="flex flex-col gap-1 text-sm">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              {message.role}
            </span>
            {message.parts.map((part, index) => {
              if (part.type === "text") {
                return (
                  <p
                    key={`${message.id}-text-${index}`}
                    className="whitespace-pre-wrap text-zinc-800"
                  >
                    {part.text}
                  </p>
                );
              }
              if (part.type.startsWith("tool-")) {
                return (
                  <ToolPartView
                    key={`${message.id}-${part.type}-${index}`}
                    part={part}
                    onApprove={(approvalId) => {
                      void addToolApprovalResponse({
                        id: approvalId,
                        approved: true,
                      });
                    }}
                    onDeny={(approvalId) => {
                      void addToolApprovalResponse({
                        id: approvalId,
                        approved: false,
                        reason: "User cancelled write",
                      });
                    }}
                  />
                );
              }
              return null;
            })}
          </div>
        ))}
        {busy ? (
          <p className="text-xs text-zinc-500" data-testid="notes-ai-loading">
            Streaming…
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="text-sm text-red-600" data-testid="notes-ai-chat-error">
          {error.message}
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={!status?.available || busy}
          placeholder={
            noteId
              ? "Ask about this note…"
              : "Search notes or ask to draft one…"
          }
          className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm disabled:opacity-60"
          data-testid="notes-ai-input"
        />
        <button
          type="submit"
          disabled={!status?.available || busy || !input.trim()}
          className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </section>
  );
}
