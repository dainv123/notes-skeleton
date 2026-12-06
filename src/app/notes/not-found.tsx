import Link from "next/link";

export default function NoteNotFound() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold">Note not found</h1>
      <p className="text-sm text-zinc-600">
        Missing note or you do not own this resource.
      </p>
      <Link href="/notes" className="text-sm text-zinc-900 underline">
        Back to notes
      </Link>
    </div>
  );
}
