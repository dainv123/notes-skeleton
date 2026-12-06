"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FormEvent } from "react";

export function CreateNoteForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get("title") ?? "");
    const body = String(formData.get("body") ?? "");

    startTransition(async () => {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string; note?: { id: string } }
        | null;

      if (!response.ok) {
        setError(payload?.error ?? "Create failed");
        return;
      }

      form.reset();
      if (payload?.note?.id) {
        router.push(`/notes/${payload.note.id}`);
      }
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-4"
    >
      <h2 className="text-sm font-semibold text-zinc-900">Create note</h2>
      <input
        name="title"
        placeholder="Title"
        required
        className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
      />
      <textarea
        name="body"
        placeholder="Body"
        rows={4}
        className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
      />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
      >
        {isPending ? "Saving…" : "Create"}
      </button>
    </form>
  );
}
