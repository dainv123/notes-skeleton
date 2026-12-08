import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateNoteForm } from "@/components/create-note-form";
import { NotesAiPanel } from "@/components/notes-ai-panel";
import { parseTags } from "@/lib/ai/tags";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function NotesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/notes");
  }

  const notes = await prisma.note.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
        <p className="text-sm text-zinc-600">
          List + create for the signed-in user. Ownership is enforced in Route
          Handlers.
        </p>
      </div>

      <NotesAiPanel />

      <CreateNoteForm />

      {notes.length === 0 ? (
        <p className="text-sm text-zinc-500">No notes yet. Create the first one.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
          {notes.map((note) => {
            const tags = parseTags(note.tags);
            return (
              <li key={note.id}>
                <Link
                  href={`/notes/${note.id}`}
                  className="flex flex-col gap-1 px-4 py-3 hover:bg-zinc-50"
                >
                  <span className="font-medium text-zinc-900">{note.title}</span>
                  <span className="line-clamp-2 text-sm text-zinc-500">
                    {note.body || "Empty body"}
                  </span>
                  {tags.length > 0 ? (
                    <span className="text-xs text-zinc-400">
                      {tags.join(" · ")}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
