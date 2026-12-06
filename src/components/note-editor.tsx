"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FormEvent } from "react";

type NoteEditorProps = {
  note: {
    id: string;
    title: string;
    body: string;
    tags: string[];
  };
};

export function NoteEditor({ note }: NoteEditorProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "");
    const body = String(formData.get("body") ?? "");
    const tags = String(formData.get("tags") ?? "");

    startTransition(async () => {
      const response = await fetch(`/api/notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, tags }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setError(payload?.error ?? "Update failed");
        return;
      }

      setMessage("Saved");
      router.refresh();
    });
  }

  function onDelete() {
    if (!window.confirm("Delete this note?")) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const response = await fetch(`/api/notes/${note.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(payload?.error ?? "Delete failed");
        return;
      }
      router.push("/notes");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSave} className="flex flex-col gap-3">
      <input
        name="title"
        defaultValue={note.title}
        required
        className="rounded-md border border-zinc-300 px-3 py-2 text-lg font-semibold"
      />
      <textarea
        name="body"
        defaultValue={note.body}
        rows={12}
        className="rounded-md border border-zinc-300 px-3 py-2 text-sm leading-6"
      />
      <label className="flex flex-col gap-1 text-sm text-zinc-700">
        Tags (comma-separated)
        <input
          name="tags"
          defaultValue={note.tags.join(", ")}
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
        >
          {isPending ? "Working…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={isPending}
          className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          Delete
        </button>
      </div>
    </form>
  );
}
