import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { NoteEditor } from "@/components/note-editor";
import { NotesAiPanel } from "@/components/notes-ai-panel";
import { parseTags } from "@/lib/ai/tags";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

type NoteDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function NoteDetailPage({ params }: NoteDetailPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/notes");
  }

  const { id } = await params;
  const note = await prisma.note.findFirst({
    where: { id, userId: user.id },
  });

  if (!note) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/notes" className="text-sm text-zinc-600 hover:text-zinc-900">
        ← Back to notes
      </Link>
      <NotesAiPanel noteId={note.id} noteTitle={note.title} />
      <NoteEditor
        note={{
          id: note.id,
          title: note.title,
          body: note.body,
          tags: parseTags(note.tags),
        }}
      />
    </div>
  );
}
